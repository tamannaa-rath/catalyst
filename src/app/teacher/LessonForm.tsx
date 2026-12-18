"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Flame } from "@/components/Flame";
import { Button } from "@/components/ui";
import type { ClassRow } from "@/lib/teacher";
import { createLesson, readBoard, type FormState } from "./actions";

// Kept here (not imported from lib/quiz) because that file is server-only.
const COUNTS = [5, 10, 15];
const LEVELS = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Mixed" },
  { value: "hard", label: "Hard" },
];
const MAX_CHAPTERS = 3;

export type Chapter = { id: string; title: string; pages: number };

export function LessonForm({ classes, startClass, chapters }: {
  classes: ClassRow[];
  startClass?: string;
  chapters: Record<string, Chapter[]>; // ready chapters per class
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(createLesson, {});
  const [classId, setClassId] = useState(startClass ?? (classes.length === 1 ? classes[0].id : ""));
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(5);
  const [level, setLevel] = useState("medium");
  const [picked, setPicked] = useState<string[]>([]);

  const cls = classes.find((c) => c.id === classId);
  const locked = !cls;
  const classChapters = cls ? chapters[cls.id] ?? [] : [];

  return (
    <form action={action} className="flex flex-col gap-5">
      <label className="flex flex-col gap-2 text-sm font-extrabold text-muted">
        <span className="flex items-center justify-between">
          CLASS
          {locked && <span className="rounded-full bg-marigold px-2 py-0.5 text-[12px] text-ink">Start here</span>}
        </span>
        <select
          name="classId"
          value={classId}
          onChange={(e) => { setClassId(e.target.value); setPicked([]); }}
          required
          className={`min-h-14 rounded-2xl border-2 bg-white px-4 text-lg font-extrabold text-ink focus:border-brand focus:outline-none ${locked ? "border-brand" : "border-line"}`}
        >
          <option value="" disabled>
            Choose a class
          </option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              Grade {c.grade} · {c.name}
            </option>
          ))}
        </select>
        <span className="text-[13px] font-semibold">Classes are set up by your school admin.</span>
      </label>

      {/* Everything below stays dimmed until a class is chosen, as in the wireframe. */}
      <fieldset disabled={locked || pending} className={`flex min-w-0 flex-col gap-5 transition-opacity ${locked ? "opacity-40" : ""}`}>
        <label className="flex flex-col gap-2 text-sm font-extrabold text-muted">
          TODAY&apos;S TOPIC{cls && ` for Grade ${cls.grade}`}
          <textarea
            name="topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            rows={4}
            maxLength={500}
            required
            placeholder="Photosynthesis: chlorophyll, sunlight, glucose. Did the leaf-in-iodine experiment."
            className="resize-none rounded-2xl border-2 border-line bg-white p-4 text-base font-semibold text-ink focus:border-brand focus:outline-none"
          />
          <span className="text-[13px] font-semibold">One line is enough. Catalyst writes the quiz from it.</span>
        </label>

        <div className="flex gap-3">
          <SpeakButton onText={(t) => setTopic((old) => (old ? `${old.trim()} ${t}` : t).slice(0, 500))} />
          <BoardPhoto classId={classId} onTopic={setTopic} />
        </div>

        {/* T5: chapters from the class library (optional) */}
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-extrabold text-muted">USE THE TEXTBOOK <span className="font-semibold">(optional)</span></span>
            {cls && <Link href={`/teacher/library?class=${cls.id}`} className="text-sm font-extrabold text-brand no-underline">Add a chapter</Link>}
          </div>
          {classChapters.length === 0 ? (
            <p className="rounded-2xl bg-white p-3 text-sm font-semibold text-muted shadow-[0_3px_0_var(--color-line)]">
              {cls ? `No chapters for ${cls.name} yet. Add one and Catalyst writes questions from its pages.` : "Choose a class to see its chapters."}
            </p>
          ) : (
            classChapters.map((ch) => {
              const on = picked.includes(ch.id);
              const full = !on && picked.length >= MAX_CHAPTERS;
              return (
                <label key={ch.id} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 bg-white px-3 ${on ? "border-brand" : "border-line"} ${full ? "opacity-50" : ""}`}>
                  <input type="checkbox" name="doc" value={ch.id} checked={on} disabled={full}
                    onChange={() => setPicked(on ? picked.filter((x) => x !== ch.id) : [...picked, ch.id])}
                    className="size-5 shrink-0 accent-brand" />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-extrabold">{ch.title}</span>
                    <span className="text-[13px] font-bold text-muted">{ch.pages} pages</span>
                  </span>
                </label>
              );
            })
          )}
          {classChapters.length > 0 && <span className="text-[13px] font-semibold text-muted">Pick up to {MAX_CHAPTERS}. Questions will say which page they came from.</span>}
        </div>

        <Choice name="count" label="Questions" value={String(count)} onChange={(v) => setCount(Number(v))}
          options={COUNTS.map((c) => ({ value: String(c), label: String(c) }))} />
        <Choice name="level" label="Difficulty" value={level} onChange={setLevel} options={LEVELS} />
      </fieldset>

      {state.error && (
        <p role="alert" className="rounded-2xl bg-oops-bg p-4 font-bold text-oops-ink">
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={locked || pending || topic.trim().length < 3}>
        {pending ? (
          <>
            <Flame size={22} className="animate-pulse" /> Writing your quiz…
          </>
        ) : (
          "Make today's quiz"
        )}
      </Button>
      <p className="-mt-2 text-center text-[13px] font-semibold text-muted">
        {pending ? "Writing and checking the questions takes about 20 seconds." : "You can check and edit every question before children see it."}
      </p>
    </form>
  );
}

/* ---------- Speak instead: the phone's own speech-to-text ---------- */

type Recognition = {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null;
  start(): void; stop(): void;
};
type RecognitionCtor = new () => Recognition;

function SpeakButton({ onText }: { onText: (t: string) => void }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);

  // Only some browsers have speech recognition (Chrome, Android, Safari). Check after the page loads.
  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    const ok = !!(w.SpeechRecognition || w.webkitSpeechRecognition);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading a browser feature once, after hydration
    setSupported(ok);
  }, []);

  function toggle() {
    if (listening) return rec.current?.stop();
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "en-IN";
    r.interimResults = false;
    r.continuous = false;
    r.onresult = (e) => onText(Array.from(e.results).map((x) => x[0].transcript).join(" "));
    r.onerror = (e) => setNote(e.error === "not-allowed" ? "Allow the microphone to speak the topic." : "Didn't catch that. Try again.");
    r.onend = () => setListening(false);
    rec.current = r;
    setNote(null);
    setListening(true);
    r.start();
  }

  if (!supported) return null;
  return (
    <div className="flex flex-1 flex-col gap-1">
      <button type="button" onClick={toggle} aria-pressed={listening}
        className={`flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-3 font-extrabold ${listening ? "border-oops-ink bg-oops-bg text-oops-ink" : "border-muted bg-white text-ink"}`}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
        {listening ? "Listening… tap to stop" : "Speak instead"}
      </button>
      {note && <span className="text-[13px] font-bold text-oops-ink">{note}</span>}
    </div>
  );
}

/* ---------- Board photo: the AI reads the blackboard into a topic line ---------- */

// Shrinks a phone photo (often 3–5 MB) to about 1600px wide JPEG, a few hundred KB.
async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

function BoardPhoto({ classId, onTopic }: { classId: string; onTopic: (t: string) => void }) {
  const [busy, start] = useTransition();
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  function pick(file: File | undefined) {
    if (!file) return;
    start(async () => {
      setNote(null);
      try {
        const r = await readBoard(classId, await shrink(file));
        if (r.ok) { onTopic(r.topic); setNote({ ok: true, text: "Read from your board photo. Check it and edit if needed." }); }
        else setNote({ ok: false, text: r.error });
      } catch {
        setNote({ ok: false, text: "Couldn't open that photo. Try another one." });
      }
    });
  }

  return (
    <div className="flex flex-1 flex-col gap-1">
      <label className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-muted bg-white px-3 font-extrabold ${busy ? "opacity-60" : ""}`}>
        <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={busy} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="6" width="18" height="14" rx="2" /><circle cx="12" cy="13" r="3.5" /><path d="M8 6l1.5-2h5L16 6" /></svg>
        {busy ? "Reading…" : "Board photo"}
      </label>
      {note && <span className={`text-[13px] font-bold ${note.ok ? "text-go-dark" : "text-oops-ink"}`}>{note.text}</span>}
    </div>
  );
}

/* ---------- A row of chip-style radio buttons (real radios, so the keyboard and screen readers work) ---------- */

function Choice({ name, label, value, onChange, options }: {
  name: string; label: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex items-center justify-between gap-3">
      <span className="font-heading text-lg font-extrabold">{label}</span>
      <div className="flex gap-2">
        {options.map((o) => (
          <label key={o.value} className="cursor-pointer">
            <input type="radio" name={name} value={o.value} checked={value === o.value}
              onChange={() => onChange(o.value)} className="peer sr-only" />
            <span className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-brand-soft px-4 font-extrabold text-ink peer-checked:bg-brand peer-checked:text-white peer-focus-visible:outline-4 peer-focus-visible:outline-brand-light">
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
