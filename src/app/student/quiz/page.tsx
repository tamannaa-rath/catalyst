import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Screen } from "@/components/ui";
import { getToday } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { todaysQuiz } from "@/lib/student";
import { QuizScreen } from "./QuizScreen";

// S4 · Taking today's quiz
export default function QuizPage() {
  return (
    <Screen>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Getting your questions…</p>}>
        <TakeQuiz />
      </Suspense>
    </Screen>
  );
}

async function TakeQuiz() {
  const me = await requireRole("child");
  const quiz = await todaysQuiz(me.id, await getToday());
  if (!quiz || quiz.questions.length === 0) redirect("/student"); // Start makes the quiz
  if (quiz.finished_at) redirect("/student/done");
  return <QuizScreen quiz={quiz} />;
}
