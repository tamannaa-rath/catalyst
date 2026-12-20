import "server-only";
import { after } from "next/server";
import { db } from "@/lib/db";
import { ensureVariant, recordAnswer } from "@/lib/revision";
import type { Person } from "@/lib/session";
import { cleanWhy } from "@/lib/why";

// chosen: the answer that counts. Usually the one just tapped; for a question answered before
// (a second tab, an old copy of the page, or answers sent from offline), the first answer, with already: true.
export type AnswerResult =
  | { ok: true; correct: boolean; chosen: number; answerIndex: number; why: string; already?: boolean }
  | { ok: false; error: string };

// Saves one answer: the online quiz and answers sent in from offline both come through here, so they
// count exactly the same way (first answer counts, revision memory, the teacher's summary).
// answeredOn: the quiz's day. today: the real "today", for when revision comes back.
export async function saveAnswer(
  child: Person,
  quizId: string,
  questionId: string,
  chosen: number,
  answeredOn: string,
  today: string,
): Promise<AnswerResult> {
  if (!Number.isInteger(chosen) || chosen < 0 || chosen > 3) return { ok: false, error: "Pick one of the answers." };

  const { data: q } = await db.from("questions").select("answer_index, why, concept, options").eq("id", questionId).single();
  if (!q) return { ok: false, error: "That question has been removed." };

  const { error } = await db.from("attempts").insert({
    child_id: child.id,
    quiz_id: quizId,
    question_id: questionId,
    chosen_index: chosen,
    is_correct: chosen === q.answer_index,
    answered_on: answeredOn,
  });

  // Already answered: the first answer counts.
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
    childId: child.id,
    classId: child.class_id ?? "",
    questionId,
    concept: q.concept,
    chosenText: (q.options as string[])[chosen],
    correct,
    today,
  });
  // Write the reworded question after the answer is saved, so nobody waits for the AI.
  if (followUp) after(() => ensureVariant(followUp.variantOf, followUp.simpler));

  return { ok: true, correct, chosen, answerIndex: q.answer_index, why: cleanWhy(q.why) };
}

// Marks a quiz finished (keeps the streak) once every question has an answer. Safe to call twice.
export async function markFinished(quizId: string) {
  await db.from("quizzes").update({ finished_at: new Date().toISOString() }).eq("id", quizId).is("finished_at", null);
}
