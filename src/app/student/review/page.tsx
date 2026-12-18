import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink, Card, Screen } from "@/components/ui";
import { getToday } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { todaysQuiz } from "@/lib/student";

// Review my answers (after finishing). Only shown once the quiz is finished, so it can't be used to peek.
export default function ReviewAnswersPage() {
  return (
    <Screen>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Loading…</p>}>
        <Answers />
      </Suspense>
    </Screen>
  );
}

async function Answers() {
  const me = await requireRole("child");
  const quiz = await todaysQuiz(me.id, await getToday());
  if (!quiz?.finished_at) redirect("/student");

  return (
    <>
      <Link href="/student/done" className="flex min-h-11 items-center gap-1 font-extrabold text-brand no-underline">
        <span aria-hidden="true">‹</span> Back
      </Link>
      <h1 className="text-[32px] leading-tight font-extrabold">Your answers</h1>

      {quiz.questions.map((q, n) => {
        const a = q.answered!;
        return (
          <Card key={q.id}>
            <span className={`self-start rounded-full px-2.5 py-1 text-[12px] font-extrabold ${a.correct ? "bg-mint-soft" : "bg-marigold-soft"}`}>
              Q{n + 1} · {a.correct ? "Right" : "Coming back soon"}
            </span>
            <p className="text-lg leading-snug font-extrabold">{q.stem}</p>
            {!a.correct && (
              <p className="rounded-xl bg-oops-bg px-3 py-2 font-bold text-oops-ink">You picked: {q.options[a.chosen]}</p>
            )}
            <p className="rounded-xl bg-mint-wash px-3 py-2 font-bold text-go-dark">✓ {q.options[a.answer_index]}</p>
            <p className="text-sm font-semibold text-muted">{a.why}</p>
          </Card>
        );
      })}

      <ButtonLink href="/student">Back home</ButtonLink>
    </>
  );
}
