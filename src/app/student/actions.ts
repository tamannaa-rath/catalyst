"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { db, getToday } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { ensureVariant, recordAnswer } from "@/lib/revision";
import { getOrBuildQuiz, loadQuiz } from "@/lib/student";
import { cleanWhy } from "@/lib/why";

/* ---------- S3: Start today's quiz ---------- */

export async function startQuiz() {
  const me = await requireRole("child");
  const quizId = await getOrBuildQuiz(me, await getToday());
  redirect(quizId ? "/student/quiz" : "/student");
}

/* ---------- S4: check one answer ---------- */

export type AnswerResult =
  // chosen: the answer that counts. Usually the one just tapped; for a question answered before
  // (a second tab, or an old copy of the page), the first answer, with already: true.
  | { ok: true; correct: boolean; chosen: number; answerIndex: number; why: string; already?: boolean }
  | { ok: false; error: string };

export async function answerQuestion(quizId: string, questionId: string, chosen: number): Promise<AnswerResult> {
  const me = await requireRole("child");
  if (!Number.isInteger(chosen) || chosen < 0 || chosen > 3) return { ok: false, error: "Pick one of the answers." };

  const today = await getToday();
  const quiz = await loadQuiz(me.id, quizId);
  if (!quiz) return { ok: false, error: "This quiz isn't yours." };
  if (quiz.quiz_date !== today) return { ok: false, error: "This quiz has closed. Today's quiz is on your home screen." };
  if (!quiz.questions.some((q) => q.id === questionId)) return { ok: false, error: "That question isn't in your quiz." };

  const { data: q } = await db.from("questions").select("answer_index, why, concept, options").eq("id", questionId).single();
  if (!q) return { ok: false, error: "That question has been removed." };

  const { error } = await db.from("attempts").insert({
    child_id: me.id,
    quiz_id: quizId,
    question_id: questionId,
    chosen_index: chosen,
    is_correct: chosen === q.answer_index,
    answered_on: today,
  });

  // Already answered (a double tap, or a second tab): the first answer counts.
  if (error?.code === "23505") {
    const { data: first } = await db
      .from("attempts")
      .select("is_correct, chosen_index")
      .eq("quiz_id", quizId)
      .eq("question_id", questionId)
      .single();
    return {
      ok: true,
      correct: first?.is_correct ?? false,
      chosen: first?.chosen_index ?? chosen,
      answerIndex: q.answer_index,
      why: cleanWhy(q.why),
      already: true,
    };
  }
  if (error) return { ok: false, error: "Couldn't save your answer. Check your internet and tap Check again." };

  // Revision memory: a wrong answer brings the idea back in a few days; right answers retire it.
  const correct = chosen === q.answer_index;
  const followUp = await recordAnswer({
    childId: me.id,
    classId: me.class_id ?? "",
    questionId,
    concept: q.concept,
    chosenText: (q.options as string[])[chosen],
    correct,
    today,
  });
  // Write the reworded question after the child already has their result, so they never wait for the AI.
  if (followUp) after(() => ensureVariant(followUp.variantOf, followUp.simpler));

  return { ok: true, correct, chosen, answerIndex: q.answer_index, why: cleanWhy(q.why) };
}

/* ---------- S4c: finish and keep the streak ---------- */

export async function finishQuiz(quizId: string) {
  const me = await requireRole("child");
  const quiz = await loadQuiz(me.id, quizId);
  if (!quiz) redirect("/student");
  if (quiz.questions.some((q) => !q.answered)) redirect("/student/quiz"); // not done yet

  if (!quiz.finished_at) {
    await db.from("quizzes").update({ finished_at: new Date().toISOString() }).eq("id", quiz.id).is("finished_at", null);
  }
  redirect("/student/done");
}
