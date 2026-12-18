"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { createUpload, MAX_MB, readDocument, removeDocument, type DocRow } from "@/lib/documents";
import { LIMIT_MESSAGE, allowAI } from "@/lib/limits";
import { requireRole } from "@/lib/session";
import { teacherClasses } from "@/lib/teacher";

export type StartResult = { ok: true; docId: string; signedUrl: string } | { ok: false; error: string };

const Start = z.object({
  classId: z.uuid(),
  title: z.string().trim().min(2, { error: "Give the chapter a name." }).max(80, { error: "Keep the name under 80 characters." }),
  size: z.number().int().positive().max(MAX_MB * 1024 * 1024, { error: `That PDF is bigger than ${MAX_MB} MB. Upload one chapter at a time.` }),
  type: z.literal("application/pdf", { error: "Only PDF files can be added." }),
});

// T5 · Step 1: check it's a PDF for one of the teacher's classes, then hand back a one-time upload link.
export async function startUpload(classId: string, title: string, size: number, type: string): Promise<StartResult> {
  const me = await requireRole("teacher");
  const input = Start.safeParse({ classId, title, size, type });
  if (!input.success) return { ok: false, error: input.error.issues[0].message };
  if (!(await teacherClasses(me.id)).some((c) => c.id === classId)) return { ok: false, error: "That class isn't yours." };
  if (!(await allowAI(me.id, "upload"))) return { ok: false, error: LIMIT_MESSAGE };
  try {
    return { ok: true, ...(await createUpload(classId, me.id, input.data.title)) };
  } catch (e) {
    console.error("[startUpload]", e);
    return { ok: false, error: "Couldn't start the upload. Please try again." };
  }
}

// Only the teacher of the chapter's class can touch it.
async function ownDoc(docId: string) {
  const me = await requireRole("teacher");
  const { data: doc } = await db.from("documents").select("id, class_id").eq("id", docId).maybeSingle();
  return doc && (await teacherClasses(me.id)).some((c) => c.id === doc.class_id) ? doc : null;
}

// T5 · Step 2: the PDF is in Storage; read its pages.
export async function finishUpload(docId: string): Promise<{ ok: true; doc: DocRow } | { ok: false; error: string }> {
  if (!(await ownDoc(docId))) return { ok: false, error: "That chapter isn't yours." };
  const doc = await readDocument(docId);
  refresh();
  return doc.status === "ready" ? { ok: true, doc } : { ok: false, error: doc.error ?? "Couldn't read that PDF." };
}

export async function deleteDocument(formData: FormData) {
  const id = String(formData.get("docId") ?? "");
  if (await ownDoc(id)) await removeDocument(id);
  refresh();
}
