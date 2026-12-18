"use client";

import { useActionState, useState, useTransition } from "react";
import { Button, Card } from "@/components/ui";
import type { QuestionRow } from "@/lib/teacher";
import { replaceQuestion, saveQuestion, type EditState } from "../../../actions";

type Props = { lessonId: string; number: number; question: QuestionRow; source: string };

export function ReviewQuestion({ lessonId, number, question: q, source }: Props) {
  const [editing, setEditing] = useState(false);
  const [replacing, startReplace] = useTransition();
  const [replaceError, setReplaceError] = useState<string | null>(null);

  const [state, save, saving] = useActionState<EditState, FormData>(async (prev, formData) => {
    const result = await saveQuestion(lessonId, prev, formData);
    if (result.saved) setEditing(false);
    return result;
  }, {});

  function replace() {
    setReplaceError(null);
    startReplace(async () => {
      const result = await replaceQuestion(lessonId, q.id);
      if (result.error) setReplaceError(result.error);
    });
  }

  return (
    <Card className={editing ? "ring-4 ring-brand" : ""}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-marigold-soft px-2.5 py-1 text-[12px] font-extrabold">Q{number} · TODAY</span>
        <span className="text-[12px] font-bold text-muted">{source}</span>
        {q.edited && !editing && (
          <span className="ml-auto rounded-full bg-mint-soft px-2.5 py-1 text-[12px] font-extrabold">EDITED BY YOU</span>
        )}
      </div>

      {editing ? (
        <form action={save} className="flex flex-col gap-3">
          <input type="hidden" name="questionId" value={q.id} />
          <label className="flex flex-col gap-1.5 text-[12px] font-extrabold text-muted">
            QUESTION
            <textarea name="stem" defaultValue={q.stem} rows={3} required
              className="resize-none rounded-2xl border-2 border-line p-3 text-base font-bold text-ink focus:border-brand focus:outline-none" />
          </label>

          <fieldset className="flex min-w-0 flex-col gap-2">
            <legend className="mb-1.5 text-[12px] font-extrabold text-muted">OPTIONS · TAP THE CIRCLE FOR THE RIGHT ANSWER</legend>
            {q.options.map((opt, i) => (
              <div key={i} className="flex items-center gap-2">
                <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
                  <input type="radio" name="answerIndex" value={i} defaultChecked={i === q.answer_index}
                    aria-label={`Option ${i + 1} is the right answer`} className="peer sr-only" />
                  <span className="size-6 rounded-full border-3 border-brand-light bg-white peer-checked:border-go peer-checked:bg-go peer-focus-visible:outline-4 peer-focus-visible:outline-brand-light" />
                </label>
                <input name="option" defaultValue={opt} required aria-label={`Option ${i + 1}`}
                  className="min-h-11 min-w-0 flex-1 rounded-xl border-2 border-line px-3 font-bold focus:border-brand focus:outline-none" />
              </div>
            ))}
          </fieldset>

          <label className="flex flex-col gap-1.5 text-[12px] font-extrabold text-muted">
            WHY IT&apos;S RIGHT (CHILDREN SEE THIS IF THEY GET IT WRONG)
            <textarea name="why" defaultValue={q.why} rows={2} required
              className="resize-none rounded-2xl border-2 border-line p-3 text-sm font-semibold text-ink focus:border-brand focus:outline-none" />
          </label>

          {state.error && <p role="alert" className="rounded-xl bg-oops-bg p-3 text-sm font-bold text-oops-ink">{state.error}</p>}

          <div className="flex gap-3">
            <Button tone="plain" onClick={() => setEditing(false)} disabled={saving} className="min-h-12 flex-1">Cancel</Button>
            <Button type="submit" disabled={saving} className="min-h-12 flex-1">{saving ? "Saving…" : "Save"}</Button>
          </div>
        </form>
      ) : (
        <>
          <p className={`text-lg leading-snug font-extrabold ${replacing ? "opacity-40" : ""}`}>{q.stem}</p>
          <ul className={`flex flex-col gap-2 ${replacing ? "opacity-40" : ""}`}>
            {q.options.map((opt, i) => {
              const right = i === q.answer_index;
              return (
                <li key={i} className={`flex min-h-11 items-center gap-2 rounded-xl px-3 py-2 font-bold ${right ? "bg-mint-wash text-go" : "bg-bg"}`}>
                  <span aria-hidden="true" className="w-4 text-center">{right ? "✓" : ""}</span>
                  {opt}
                  {right && <span className="sr-only">(right answer)</span>}
                </li>
              );
            })}
          </ul>
          <p className="text-sm font-semibold text-muted"><span className="font-extrabold">Why:</span> {q.why}</p>
          {q.verifier_note && !q.edited && (
            <p className="rounded-xl bg-marigold-wash px-3 py-2 text-sm font-bold">{q.verifier_note}</p>
          )}

          {replaceError && <p role="alert" className="rounded-xl bg-oops-bg p-3 text-sm font-bold text-oops-ink">{replaceError}</p>}

          <div className="flex gap-3">
            <Button tone="plain" onClick={() => setEditing(true)} disabled={replacing} className="min-h-12">Edit</Button>
            <Button tone="plain" onClick={replace} disabled={replacing} className="min-h-12">
              {replacing ? "Writing a new one…" : "Replace"}
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}
