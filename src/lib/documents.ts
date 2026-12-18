import "server-only";
import { randomUUID } from "node:crypto";
import { extractText, getDocumentProxy } from "unpdf";
import { db } from "@/lib/db";

// Textbook chapters (T5). The PDF goes straight from the teacher's phone to Supabase Storage using a
// one-time upload link (hosting platforms cap request size around 4.5 MB; chapters are often bigger).
// Then the server downloads it and reads each page's text into documents.pages.

export const BUCKET = "documents";
export const MAX_MB = 20;
export const MAX_PAGES = 80;

export type DocRow = {
  id: string;
  class_id: string;
  title: string;
  status: "uploading" | "reading" | "ready" | "failed";
  page_count: number;
  empty_pages: number;
  error: string | null;
  created_at: string;
};

const COLS = "id, class_id, title, status, page_count, empty_pages, error, created_at";

// A problem the teacher can fix: its message is shown to them as is.
class Friendly extends Error {}

export async function classDocuments(classIds: string[]): Promise<DocRow[]> {
  if (!classIds.length) return [];
  const { data, error } = await db.from("documents").select(COLS).in("class_id", classIds).order("created_at", { ascending: false });
  if (error) throw new Error(`Could not load the library: ${error.message}`);
  return data as DocRow[];
}

// Step 1: a documents row + a one-time link the browser uploads the PDF to.
export async function createUpload(classId: string, teacherId: string, title: string) {
  const path = `${classId}/${randomUUID()}.pdf`;
  const { data: doc, error } = await db
    .from("documents")
    .insert({ class_id: classId, title, storage_path: path, status: "uploading", uploaded_by: teacherId })
    .select("id")
    .single();
  if (error) throw new Error(`Could not start the upload: ${error.message}`);

  const { data: link, error: linkError } = await db.storage.from(BUCKET).createSignedUploadUrl(path);
  if (linkError || !link) {
    await db.from("documents").delete().eq("id", doc.id);
    throw new Error(`Could not make an upload link: ${linkError?.message}`);
  }
  return { docId: doc.id as string, signedUrl: link.signedUrl };
}

// Step 2: read each page's text. Scanned pages (pictures of text) have none; they're counted, not read.
export async function readDocument(docId: string): Promise<DocRow> {
  const { data: doc } = await db.from("documents").select("id, storage_path").eq("id", docId).single();
  if (!doc?.storage_path) throw new Error("Document not found");
  await db.from("documents").update({ status: "reading", error: null }).eq("id", docId);

  try {
    const { data: file, error } = await db.storage.from(BUCKET).download(doc.storage_path);
    if (error || !file) throw new Friendly("The upload didn't arrive. Please try again.");
    if (file.size > MAX_MB * 1024 * 1024) throw new Friendly(`That PDF is bigger than ${MAX_MB} MB.`);

    const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
    if (pdf.numPages > MAX_PAGES) throw new Friendly(`That PDF has ${pdf.numPages} pages. Upload one chapter at a time (up to ${MAX_PAGES} pages).`);
    const { text } = await extractText(pdf, { mergePages: false });

    const pages = text.map((t, i) => ({ page: i + 1, text: t.replace(/\s+/g, " ").trim() }));
    const empty = pages.filter((p) => p.text.length < 20).length;
    if (empty === pages.length) throw new Friendly("No readable text found. Is it a scan? Try a PDF with selectable text.");

    await db.from("documents").update({ status: "ready", pages, page_count: pages.length, empty_pages: empty }).eq("id", docId);
  } catch (e) {
    const message = e instanceof Friendly ? e.message : "Couldn't read that PDF. Is it a real PDF file?";
    console.error("[readDocument]", e);
    await db.from("documents").update({ status: "failed", error: message }).eq("id", docId);
  }
  const { data: done } = await db.from("documents").select(COLS).eq("id", docId).single();
  return done as DocRow;
}

export async function removeDocument(docId: string) {
  const { data: doc } = await db.from("documents").select("storage_path").eq("id", docId).maybeSingle();
  if (doc?.storage_path) await db.storage.from(BUCKET).remove([doc.storage_path]);
  await db.from("documents").delete().eq("id", docId);
}

/* ---------- Page excerpts for the AI ---------- */

export type Source = { index: number; title: string; pages: { page: number; text: string }[] };

// The chosen chapters' pages, trimmed so the prompt stays a sensible size (about 14,000 characters).
export async function sourcesFor(docIds: string[]): Promise<{ sources: Source[]; ids: string[] }> {
  if (!docIds.length) return { sources: [], ids: [] };
  const { data } = await db.from("documents").select("id, title, pages").in("id", docIds).eq("status", "ready");
  const docs = docIds.map((id) => data?.find((d) => d.id === id)).filter(Boolean) as { id: string; title: string; pages: { page: number; text: string }[] }[];

  const budget = Math.floor(14000 / Math.max(docs.length, 1));
  const sources = docs.map((d, i) => {
    let left = budget;
    const pages = d.pages
      .filter((p) => p.text.length >= 20)
      .map((p) => {
        const text = p.text.slice(0, Math.max(0, Math.min(left, 1800)));
        left -= text.length;
        return { page: p.page, text };
      })
      .filter((p) => p.text.length > 0);
    return { index: i + 1, title: d.title, pages };
  });
  return { sources, ids: docs.map((d) => d.id) };
}
