"use client";

import { useActionState, useState } from "react";
import { Flame } from "@/components/Flame";
import { Button } from "@/components/ui";
import type { ClassRow } from "@/lib/teacher";
import { createLesson, type FormState } from "./actions";

// Kept here (not imported from lib/quiz) because that file is server-only.
const COUNTS = [5, 10, 15];
const LEVELS = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Mixed" },
  { value: "hard", label: "Hard" },
];

export function LessonForm({ classes, startClass }: { classes: ClassRow[]; startClass?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createLesson, {});
  const [classId, setClassId] = useState(startClass ?? (classes.length === 1 ? classes[0].id : ""));
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(5);
  const [level, setLevel] = useState("medium");

  const cls = classes.find((c) => c.id === classId);
  const locked = !cls;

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
          onChange={(e) => setClassId(e.target.value)}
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
        {pending ? "This takes about 10 seconds." : "You can check and edit every question before children see it."}
      </p>
    </form>
  );
}

// A row of chip-style radio buttons (real radios, so the keyboard and screen readers work).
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
