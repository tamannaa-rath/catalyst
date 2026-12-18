"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { db, getToday } from "@/lib/db";
import { actAs, getMe, requireRole } from "@/lib/demo";
import { ensureVariant, recordAnswer } from "@/lib/revision";
import { familyOf, getOrBuildQuiz, loadQuiz } from "@/lib/student";

/* ---------- S1: a child taps their name ---------- */

export async function pickChild(formData: FormData) {
  const me = await getMe();
  if (!me) redirect("/demo");

  const childId = z.uuid().safeParse(formData.get("childId"));
  const family = await familyOf(me);
  // Only a child of this phone's family. Phase 4 puts the secret picture + PIN (S2) here.
  if (!childId.success || !family.some((c) => c.id === childId.data)) redirect("/student");

  await actAs(childId.data);
  redirect("/student");
}

/* ---------- S3: Start today's quiz ---------- */

export async function startQuiz() {
  const me = await requireRole("child");
  const quizId = await getOrBuildQuiz(me, await getToday());
  redirect(quizId ? "/student/quiz" : "/student");
}

/* ---------- S4: check one answer ---------- */

export type AnswerResult =
  | { ok: true; correct: boolean; answerIndex: number; why: string }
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
      .select("is_correct")
      .eq("quiz_id", quizId)
      .eq("question_id", questionId)
      .single();
    return { ok: true, correct: first?.is_correct ?? false, answerIndex: q.answer_index, why: q.why };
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

  return { ok: true, correct, answerIndex: q.answer_index, why: q.why };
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
