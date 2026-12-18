"use client";

import { useState, useTransition } from "react";
import { Button, Field } from "@/components/ui";
import { finishUpload, startUpload } from "./actions";

// Upload one chapter: the PDF goes straight to Storage with a progress bar, then the server reads it.
export function Uploader({ classId, className }: { classId: string; className: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [stage, setStage] = useState<"idle" | "uploading" | "reading">("idle");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [, start] = useTransition();

  function pick(f: File | null) {
    setFile(f);
    setMessage(null);
    if (f && !title) setTitle(f.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").slice(0, 80));
  }

  function upload() {
    if (!file) return;
    start(async () => {
      setMessage(null);
      const begin = await startUpload(classId, title, file.size, file.type || "application/pdf");
      if (!begin.ok) return setMessage({ ok: false, text: begin.error });

      setStage("uploading");
      setProgress(0);
      const sent = await new Promise<boolean>((resolve) => {
        const body = new FormData();
        body.append("cacheControl", "3600");
        body.append("", file);
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", begin.signedUrl);
        xhr.setRequestHeader("x-upsert", "false");
        xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
        xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300);
        xhr.onerror = () => resolve(false);
        xhr.send(body);
      });
      if (!sent) {
        setStage("idle");
        return setMessage({ ok: false, text: "The upload didn't go through. Check your internet and try again." });
      }

      setStage("reading");
      const done = await finishUpload(begin.docId);
      setStage("idle");
      setProgress(null);
      if (done.ok) {
        setMessage({ ok: true, text: `Added "${done.doc.title}": ${done.doc.page_count} pages ready.` });
        setFile(null);
        setTitle("");
      } else setMessage({ ok: false, text: done.error });
    });
  }

  const busy = stage !== "idle";
  return (
    <div className="flex flex-col gap-3 rounded-[22px] bg-white p-4 shadow-[0_4px_0_var(--color-line)]">
      <h2 className="text-xl font-extrabold">Add a chapter to {className}</h2>
      <label className="flex min-h-14 cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed border-brand-light bg-bg px-4 text-center font-extrabold text-brand">
        <input type="file" accept="application/pdf,.pdf" className="sr-only" disabled={busy} onChange={(e) => pick(e.target.files?.[0] ?? null)} />
        {file ? `${file.name} · ${(file.size / 1024 / 1024).toFixed(1)} MB` : "Choose a PDF (one chapter, up to 20 MB)"}
      </label>
      {file && <Field label="CHAPTER NAME" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Ch 3 · Plants around us" disabled={busy} />}
      {progress !== null && stage === "uploading" && (
        <div className="h-3 overflow-hidden rounded-full bg-bg" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
          <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${progress}%` }} />
        </div>
      )}
      {message && <p role="status" className={`rounded-2xl p-3 font-bold ${message.ok ? "bg-mint-wash text-go-dark" : "bg-oops-bg text-oops-ink"}`}>{message.text}</p>}
      <Button onClick={upload} disabled={!file || title.trim().length < 2 || busy}>
        {stage === "uploading" ? `Uploading… ${progress ?? 0}%` : stage === "reading" ? "Reading the pages…" : "Add chapter"}
      </Button>
    </div>
  );
}
