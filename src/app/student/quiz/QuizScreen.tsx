"use client";

import Link from "next/link";
import { ReadAloud } from "@/components/ReadAloud";
import { Button } from "@/components/ui";
import type { Quiz } from "@/lib/student";
import { type QuizRun, useQuizRun } from "./useQuizRun";

const CHEERS = ["Nice one!", "You got it!", "Brilliant!", "Spot on!", "Yes!"];

// S4 · Pick an answer, then Check. S4b · Wrong: right answer + why. S4c · Last question → Finish.
export function QuizScreen({ quiz }: { quiz: Quiz }) {
  return <QuizView run={useQuizRun(quiz)} />;
}

// How the quiz looks. Used online (answers checked by the server) and offline (checked on the phone).
export function QuizView({ run, closeHref = "/student", offline = false }: { run: QuizRun; closeHref?: string; offline?: boolean }) {
  const { question: q, result, picked } = run;
  if (!q) return null;

  const progress = Math.round(((run.index + (result ? 1 : 0)) / run.total) * 100);
  const TAGS = {
    today: { label: `Today${q.topic ? ` · ${q.topic}` : ""}`, style: "bg-brand-soft text-brand" },
    revision: { label: "Revision", style: "bg-marigold-wash text-[#6E4A00]" },
    catchup: { label: "Catch-up", style: "bg-mint-wash text-go-dark" },
  };
  const tag = TAGS[q.kind];

  return (
    <div className="flex min-h-[calc(100dvh-3rem)] flex-col gap-5">
      {/* Top: close + progress */}
      <div className="flex items-center gap-3">
        <Link href={closeHref} aria-label="Close quiz" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-2xl font-extrabold text-muted no-underline shadow-[0_3px_0_var(--color-line)]">
          ×
        </Link>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-white" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Quiz progress">
          <div className="h-full rounded-full bg-marigold transition-[width] duration-500" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className={`rounded-full px-3 py-1 text-[13px] font-extrabold ${tag.style}`}>
          {run.index + 1} of {run.total} · {tag.label}
        </span>
        {/* key: a new question gets a fresh button (and stops any reading of the last one) */}
        <ReadAloud key={q.id} text={`${q.stem} ${q.options.map((o, i) => `Answer ${i + 1}: ${o}.`).join(" ")}`} />
      </div>

      <h1 className="text-[26px] leading-snug font-extrabold">{q.stem}</h1>

      {/* key: a fresh set of buttons per question, so colours from the last answer don't fade across */}
      <div key={q.id} className="flex flex-col gap-3" role="radiogroup" aria-label="Answers">
        {q.options.map((label, i) => {
          const state = !result
            ? picked === i ? "selected" : "idle"
            : i === result.answerIndex ? "right" : i === result.chosen ? "wrong" : "dim";
          const styles = {
            idle: "border-line bg-white shadow-[0_4px_0_var(--color-line)]",
            selected: "border-brand bg-brand-soft shadow-[0_4px_0_var(--color-brand-light)]",
            right: "border-go bg-mint-wash text-go-dark",
            wrong: "border-oops-ink bg-oops-bg text-oops-ink",
            dim: "border-line bg-white opacity-50",
          }[state];
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={picked === i}
              disabled={!!result || run.checking}
              onClick={() => run.pick(i)}
              className={`flex min-h-16 items-center gap-3 rounded-2xl border-3 px-4 py-3 text-left text-lg font-extrabold transition-colors ${styles}`}
            >
              <span className={`flex size-9 shrink-0 items-center justify-center rounded-full font-heading text-lg ${state === "selected" ? "bg-brand text-white" : state === "right" ? "bg-go text-white" : state === "wrong" ? "bg-oops-ink text-white" : "bg-bg"}`}>
                {state === "right" ? "✓" : state === "wrong" ? "✗" : i + 1}
              </span>
              {label}
            </button>
          );
        })}
      </div>

      {/* Bottom: Check, or the result */}
      <div className="mt-auto flex flex-col gap-3" aria-live="polite">
        {offline && (
          <p className="rounded-2xl bg-white p-3 text-sm font-bold text-muted">📴 No signal needed. Answers are saved on this phone and sent when you&apos;re back online.</p>
        )}
        {run.error && (
          <div role="alert" className="flex flex-col gap-2 rounded-2xl bg-oops-bg p-3 font-bold text-oops-ink">
            <p>{run.error}</p>
            {/* A plain link (not <Link>): with no signal, the phone's saved copy of the offline page opens */}
            {run.offlineHref && (
              <a href={run.offlineHref} className="font-extrabold text-brand underline">
                Keep playing without signal
              </a>
            )}
          </div>
        )}

        {!result ? (
          <Button onClick={run.check} disabled={picked === null || run.checking}>
            {run.checking ? "Checking…" : "Check"}
          </Button>
        ) : (
          <div className={`flex flex-col gap-3 rounded-[22px] p-4 ${result.correct ? "bg-mint-wash" : "bg-marigold-wash"}`}>
            {result.correct ? (
              <h2 className="text-2xl font-extrabold text-go-dark">{CHEERS[run.index % CHEERS.length]}</h2>
            ) : (
              <>
                <h2 className="text-2xl font-extrabold">Not quite, and that&apos;s okay</h2>
                <p className="font-extrabold text-go-dark">Right answer: {q.options[result.answerIndex]}</p>
              </>
            )}
            <p className="font-semibold">{result.why}</p>
            <div className="self-start">
              <ReadAloud
                small
                label="Read this"
                text={`${result.correct ? CHEERS[run.index % CHEERS.length] : `Not quite. The right answer is ${q.options[result.answerIndex]}.`} ${result.why}`}
              />
            </div>
            {result.already && (
              <p className="text-sm font-bold text-muted">You answered this one before, so your first answer counts.</p>
            )}
            {!result.correct && <p className="text-sm font-bold text-muted">We&apos;ll bring this one back in a few days.</p>}

            {run.isLast ? (
              <Button tone="go" onClick={run.finish} disabled={run.finishing}>
                {run.finishing ? "Saving…" : "Finish and keep my streak"}
              </Button>
            ) : (
              <Button tone={result.correct ? "go" : "brand"} onClick={run.next}>
                {result.correct ? "Continue" : "Got it, next"}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
