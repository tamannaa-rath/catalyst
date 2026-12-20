"use server";

import { redirect } from "next/navigation";
import { type AnswerResult, markFinished, saveAnswer } from "@/lib/answers";
import { getToday } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { getOrBuildQuiz, loadQuiz } from "@/lib/student";

/* ---------- S3: Start today's quiz ---------- */

export async function startQuiz() {
  const me = await requireRole("child");
  const quizId = await getOrBuildQuiz(me, await getToday());
  redirect(quizId ? "/student/quiz" : "/student");
}

/* ---------- S4: check one answer ---------- */

export type { AnswerResult };

export async function answerQuestion(quizId: string, questionId: string, chosen: number): Promise<AnswerResult> {
  const me = await requireRole("child");
  const today = await getToday();
  const quiz = await loadQuiz(me.id, quizId);
  if (!quiz) return { ok: false, error: "This quiz isn't yours." };
  if (quiz.quiz_date !== today) return { ok: false, error: "This quiz has closed. Today's quiz is on your home screen." };
  if (!quiz.questions.some((q) => q.id === questionId)) return { ok: false, error: "That question isn't in your quiz." };
  return saveAnswer(me, quizId, questionId, chosen, today, today);
}

/* ---------- S4c: finish and keep the streak ---------- */

export async function finishQuiz(quizId: string) {
  const me = await requireRole("child");
  const quiz = await loadQuiz(me.id, quizId);
  if (!quiz) redirect("/student");
  if (quiz.questions.some((q) => !q.answered)) redirect("/student/quiz"); // not done yet

  if (!quiz.finished_at) await markFinished(quiz.id);
  redirect("/student/done");
}
