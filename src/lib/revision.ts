import "server-only";
import { db } from "@/lib/db";
import { addDays } from "@/lib/days";
import { writeVariant } from "@/lib/quiz";

// How long before an idea comes back:
const AFTER_WRONG = 2; // days after getting it wrong
const AFTER_FIRST_RIGHT = 3; // days after the first right answer on it
const RIGHTS_TO_LEARN = 2; // right answers in a row before it's "learned" and stops coming back

type ReviewItem = {
  child_id: string;
  concept: string;
  class_id: string;
  last_question_id: string | null;
  due_on: string;
  right_streak: number;
  wrong_streak: number;
  status: "due" | "learned";
};

/* ---------- Remembering each answer ---------- */

// Called after every answer. Returns the question to write a reworded version of, if one is needed.
export async function recordAnswer(a: {
  childId: string;
  classId: string;
  questionId: string;
  concept: string;
  chosenText: string;
  correct: boolean;
  today: string;
}): Promise<{ variantOf: string; simpler: boolean } | null> {
  const { data: item } = await db
    .from("review_items")
    .select("*")
    .eq("child_id", a.childId)
    .eq("concept", a.concept)
    .maybeSingle<ReviewItem>();

  if (!a.correct) {
    const wrongStreak = item?.status === "due" ? item.wrong_streak + 1 : 1;
    const { error } = await db.from("review_items").upsert({
      child_id: a.childId,
      concept: a.concept,
      class_id: a.classId,
      last_question_id: a.questionId,
      last_wrong_choice: a.chosenText,
      due_on: addDays(a.today, AFTER_WRONG),
      right_streak: 0,
      wrong_streak: wrongStreak,
      status: "due",
      updated_at: new Date().toISOString(),
    });
    if (error) console.error("[recordAnswer] could not save:", error.message);
    return { variantOf: a.questionId, simpler: wrongStreak >= 2 };
  }

  // A right answer only matters for ideas the child is still working on.
  if (!item || item.status !== "due") return null;
  const rightStreak = item.right_streak + 1;
  const learned = rightStreak >= RIGHTS_TO_LEARN;
  const { error } = await db
    .from("review_items")
    .update({
      right_streak: rightStreak,
      wrong_streak: 0,
      status: learned ? "learned" : "due",
      due_on: learned ? item.due_on : addDays(a.today, AFTER_FIRST_RIGHT),
      updated_at: new Date().toISOString(),
    })
    .eq("child_id", a.childId)
    .eq("concept", a.concept);
  if (error) console.error("[recordAnswer] could not update:", error.message);
  return null;
}

/* ---------- Reworded questions, written ahead of time ---------- */

// Makes sure a reworded version of a question exists (shared by every child in the class who missed it).
// Runs in the background after the child's answer is saved, so nobody waits for the AI.
export async function ensureVariant(questionId: string, simpler: boolean): Promise<void> {
  const { data: existing } = await db
    .from("questions")
    .select("id")
    .eq("based_on_question_id", questionId)
    .eq("simpler", simpler)
    .limit(1);
  if (existing?.length) return;

  const { data: base } = await db
    .from("questions")
    .select("stem, options, answer_index, why, concept, class_id, classes:class_id (grade)")
    .eq("id", questionId)
    .maybeSingle<{ stem: string; options: string[]; answer_index: number; why: string; concept: string; class_id: string; classes: { grade: number } }>();
  if (!base) return;

  try {
    const variant = await writeVariant(base, base.classes.grade, simpler);
    const { error } = await db.from("questions").insert({
      ...variant,
      class_id: base.class_id,
      lesson_id: null,
      origin: "variant",
      based_on_question_id: questionId,
      simpler,
    });
    if (error) console.error("[ensureVariant] could not save:", error.message);
  } catch (e) {
    // Not fatal: tomorrow's quiz falls back to asking the original question again.
    console.error("[ensureVariant] AI failed:", e);
  }
}

/* ---------- Picking revision questions for a quiz ---------- */

// Up to `n` revision questions for a child today: ideas they got wrong that are due, then questions from
// earlier lessons they missed (e.g. on days they didn't practise). Read-only, so the home screen can preview it.
export async function pickRevision(
  childId: string, classId: string, today: string, n: number, exclude: string[] = [],
): Promise<{ ids: string[]; revision: number; catchup: number }> {
  if (n <= 0) return { ids: [], revision: 0, catchup: 0 };
  const picked: string[] = [];
  const taken = new Set(exclude);

  const { data: seenRows } = await db.from("attempts").select("question_id").eq("child_id", childId);
  const seen = new Set((seenRows ?? []).map((r) => r.question_id));

  // 1. Ideas due for revision, oldest first, then the ones missed most.
  const { data: due } = await db
    .from("review_items")
    .select("concept, last_question_id, wrong_streak, due_on")
    .eq("child_id", childId)
    .eq("status", "due")
    .lte("due_on", today)
    .order("due_on")
    .order("wrong_streak", { ascending: false })
    .limit(n * 2);

  for (const item of due ?? []) {
    if (picked.length >= n || !item.last_question_id) continue;
    const simpler = item.wrong_streak >= 2;
    const { data: variants } = await db
      .from("questions")
      .select("id, simpler")
      .eq("based_on_question_id", item.last_question_id)
      .order("created_at");
    // Prefer an unseen reworded question at the right level, then any unseen one, then the original.
    const fresh = (variants ?? []).filter((v) => !seen.has(v.id) && !taken.has(v.id));
    const choice = fresh.find((v) => v.simpler === simpler)?.id ?? fresh[0]?.id ?? item.last_question_id;
    if (!taken.has(choice)) {
      picked.push(choice);
      taken.add(choice);
    }
  }

  const revision = picked.length;

  // 2. Still room: catch-up questions from this class's earlier lessons the child never answered.
  if (picked.length < n) {
    const { data: earlier } = await db
      .from("lessons")
      .select("id")
      .eq("class_id", classId)
      .eq("status", "ready")
      .lt("lesson_date", today)
      .order("lesson_date", { ascending: false })
      .limit(10);
    const lessonIds = (earlier ?? []).map((l) => l.id);
    if (lessonIds.length) {
      const { data: qs } = await db.from("questions").select("id, lesson_id").in("lesson_id", lessonIds);
      for (const lessonId of lessonIds) {
        for (const q of (qs ?? []).filter((x) => x.lesson_id === lessonId)) {
          if (picked.length >= n) break;
          if (!seen.has(q.id) && !taken.has(q.id)) {
            picked.push(q.id);
            taken.add(q.id);
          }
        }
      }
    }
  }
  return { ids: picked, revision, catchup: picked.length - revision };
}
