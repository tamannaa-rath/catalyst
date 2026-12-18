"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Flame } from "@/components/Flame";
import { Button, ButtonLink, Card } from "@/components/ui";
import { retryLesson } from "../../actions";

// While the questions are being written in the background, check every few seconds and when the
// teacher comes back to the tab. A dropped connection just means the next check tries again.
export function Writing({ count, topic }: { count: number; topic: string }) {
  const router = useRouter();
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const tick = setInterval(() => setSeconds((s) => s + 1), 1000);
    const check = setInterval(() => router.refresh(), 3000);
    const onShow = () => document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", onShow);
    return () => {
      clearInterval(tick);
      clearInterval(check);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [router]);

  const checking = seconds >= 25; // writing usually takes about 25 s, then the checker reads them

  return (
    <>
      <div className="flex flex-col items-center gap-2 pt-4 text-center" role="status" aria-live="polite">
        <div className="animate-pulse">
          <Flame size={72} />
        </div>
        <h1 className="text-[30px] leading-tight font-extrabold">Making today&apos;s quiz…</h1>
        <p className="font-semibold text-muted">About a minute.</p>
      </div>

      <Card>
        <Step done={checking} active={!checking} text={`Writing ${count} questions on your lesson`} />
        <Step done={false} active={checking} text="Checking each one has one right answer and suits the grade" />
        <p className="rounded-2xl bg-bg p-3 text-sm font-semibold text-muted">
          <span className="font-extrabold text-ink">Topic:</span> {topic}
        </p>
      </Card>

      <p className="text-center text-sm font-semibold text-muted">
        You can leave this page. The quiz and its WhatsApp link will be here when you come back.
      </p>
    </>
  );
}

function Step({ done, active, text }: { done: boolean; active: boolean; text: string }) {
  return (
    <p className={`flex items-center gap-3 font-bold ${done || active ? "text-ink" : "text-muted"}`}>
      <span
        aria-hidden="true"
        className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm ${
          done ? "bg-mint text-white" : active ? "animate-pulse bg-marigold-soft" : "bg-line"
        }`}
      >
        {done ? "✓" : ""}
      </span>
      {text}
    </p>
  );
}

export function WritingFailed({ lessonId, topic }: { lessonId: string; topic: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <div className="flex flex-col items-center gap-2 pt-4 text-center">
        <Flame size={72} />
        <h1 className="text-[30px] leading-tight font-extrabold">Catalyst couldn&apos;t write the questions</h1>
        <p className="font-semibold text-muted">The AI was too busy just now. Your lesson is saved, so you can try again.</p>
      </div>
      <Card>
        <p className="rounded-2xl bg-bg p-3 text-sm font-semibold text-muted">
          <span className="font-extrabold text-ink">Topic:</span> {topic}
        </p>
        {error && <p className="font-bold text-oops-ink" role="alert">{error}</p>}
        <Button
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await retryLesson(lessonId);
              setError(r.error ?? null);
            })
          }
        >
          {pending ? "Starting…" : "Try again"}
        </Button>
        <ButtonLink href="/teacher" tone="plain">Change the lesson</ButtonLink>
      </Card>
    </>
  );
}
