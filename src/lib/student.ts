import "server-only";
import { db } from "@/lib/db";
import type { Person } from "@/lib/demo";
import { mondayOf } from "@/lib/days";
import { split } from "@/lib/quiz";
import { pickRevision } from "@/lib/revision";

/* ---------- Types ---------- */

export type TodayLesson = { id: string; topic: string; question_count: number; classes: { name: string; grade: number } };

// What the child's screen gets for a question. The answer is NOT included until they've answered,
// so it can't be read from the page.
export type QuizQuestion = {
  id: string;
  stem: string;
  options: string[];
  // today = from the lesson taught on the quiz's day; revision = something this child got wrong before;
  // catchup = from an earlier lesson they never answered. (The concept label is never sent: it can give away answers.)
  kind: "today" | "revision" | "catchup";
  topic: string | null; // short lesson topic, for today's questions
  answered: null | { chosen: number; correct: boolean; answer_index: number; why: string };
};

export type Quiz = { id: string; quiz_date: string; finished_at: string | null; questions: QuizQuestion[] };

/* ---------- Family: the children who can use this phone ---------- */

// Until real logins (Phase 4), "this phone's family" comes from the demo picker:
// a parent sees their children; a child sees themselves and their brothers and sisters.
export async function familyOf(me: Person): Promise<{ id: string; name: string; grade: number; className: string }[]> {
  const parentId = me.role === "parent" ? me.id : me.role === "child" ? me.parent_id : null;
  let query = db.from("people").select("id, name, classes:class_id (name, grade)").eq("role", "child");
  if (parentId) query = query.eq("parent_id", parentId);
  else if (me.role === "child") query = query.eq("id", me.id);
  else return [];

  const { data, error } = await query.order("name").returns<{ id: string; name: string; classes: { name: string; grade: number } | null }[]>();
  if (error) throw new Error(`Could not load family: ${error.message}`);
  return data.map((c) => ({ id: c.id, name: c.name, grade: c.classes?.grade ?? 0, className: c.classes?.name ?? "" }))
    .sort((a, b) => b.grade - a.grade);
}

/* ---------- Today's lesson and quiz ---------- */

export async function todayLesson(classId: string, today: string): Promise<TodayLesson | null> {
  const { data, error } = await db
    .from("lessons")
    .select("id, topic, question_count, classes:class_id (name, grade)")
    .eq("class_id", classId)
    .eq("lesson_date", today)
    .order("created_at", { ascending: false })
    .limit(1)
    .returns<TodayLesson[]>();
  if (error) throw new Error(`Could not load today's lesson: ${error.message}`);
  return data[0] ?? null;
}

// Returns the child's quiz for today, making it the first time:
// today's questions first, then revision picked for this child (5 → 3 + 2, 10 → 6 + 4, 15 → 9 + 6).
export async function getOrBuildQuiz(child: Person, today: string): Promise<string | null> {
  const existing = await quizIdFor(child.id, today);
  if (existing) return existing;
  if (!child.class_id) return null;

  const lesson = await todayLesson(child.class_id, today);
  if (!lesson) return null;

  const { data: qs, error } = await db
    .from("questions")
    .select("id")
    .eq("lesson_id", lesson.id)
    .order("created_at")
    .order("id");
  if (error) throw new Error(`Could not load questions: ${error.message}`);
  if (!qs.length) return null;

  const { today: nToday, revision: nRevision } = split(lesson.question_count);
  const todayIds = qs.slice(0, nToday).map((q) => q.id);
  const { ids: revisionIds } = await pickRevision(child.id, child.class_id, today, nRevision, todayIds);

  const { error: insertError } = await db
    .from("quizzes")
    .insert({ child_id: child.id, quiz_date: today, question_ids: [...todayIds, ...revisionIds] });
  // 23505 = someone (a double tap) already made it. Either way, read it back.
  if (insertError && insertError.code !== "23505") throw new Error(`Could not make the quiz: ${insertError.message}`);
  return quizIdFor(child.id, today);
}

async function quizIdFor(childId: string, day: string): Promise<string | null> {
  const { data } = await db.from("quizzes").select("id").eq("child_id", childId).eq("quiz_date", day).maybeSingle();
  return data?.id ?? null;
}

export async function loadQuiz(childId: string, quizId: string): Promise<Quiz | null> {
  const { data: quiz } = await db
    .from("quizzes")
    .select("id, quiz_date, finished_at, question_ids")
    .eq("id", quizId)
    .eq("child_id", childId)
    .maybeSingle<{ id: string; quiz_date: string; finished_at: string | null; question_ids: string[] }>();
  if (!quiz) return null;

  const [{ data: rows, error }, { data: attempts }] = await Promise.all([
    db
      .from("questions")
      .select("id, stem, options, why, answer_index, lessons:lesson_id (lesson_date, topic)")
      .in("id", quiz.question_ids)
      .returns<{ id: string; stem: string; options: string[]; why: string; answer_index: number; lessons: { lesson_date: string; topic: string } | null }[]>(),
    db.from("attempts").select("question_id, chosen_index, is_correct").eq("quiz_id", quiz.id),
  ]);
  if (error) throw new Error(`Could not load questions: ${error.message}`);

  // Questions this child answered in an EARLIER quiz: asking one again is revision, not catch-up.
  const { data: before } = await db
    .from("attempts")
    .select("question_id")
    .eq("child_id", childId)
    .neq("quiz_id", quiz.id)
    .in("question_id", quiz.question_ids);
  const seenBefore = new Set((before ?? []).map((a) => a.question_id));

  const byId = new Map(rows.map((r) => [r.id, r]));
  const answers = new Map((attempts ?? []).map((a) => [a.question_id, a]));

  // Keep the order the quiz was built in. Skip a question the teacher has since deleted.
  const questions: QuizQuestion[] = quiz.question_ids.flatMap((id) => {
    const q = byId.get(id);
    if (!q) return [];
    const a = answers.get(id);
    return [{
      id: q.id,
      stem: q.stem,
      options: q.options as string[],
      kind: q.lessons?.lesson_date === quiz.quiz_date ? "today" : !q.lessons || seenBefore.has(q.id) ? "revision" : "catchup",
      topic: q.lessons?.lesson_date === quiz.quiz_date ? q.lessons.topic.split(/[:.]/)[0].trim() : null,
      answered: a ? { chosen: a.chosen_index, correct: a.is_correct, answer_index: q.answer_index, why: q.why } : null,
    }];
  });

  return { id: quiz.id, quiz_date: quiz.quiz_date, finished_at: quiz.finished_at, questions };
}

export async function todaysQuiz(childId: string, today: string): Promise<Quiz | null> {
  const id = await quizIdFor(childId, today);
  return id ? loadQuiz(childId, id) : null;
}

/* ---------- Streaks ---------- */

// A streak counts the class's lesson days in a row that the child finished.
// Days with no lesson (weekends, holidays) don't break it, and today only counts once it's done.
export async function streakFor(childId: string, classId: string, today: string): Promise<number> {
  const [{ data: lessonDays }, { data: done }] = await Promise.all([
    db.from("lessons").select("lesson_date").eq("class_id", classId).lte("lesson_date", today).order("lesson_date", { ascending: false }).limit(400),
    db.from("quizzes").select("quiz_date").eq("child_id", childId).not("finished_at", "is", null).lte("quiz_date", today),
  ]);
  const finished = new Set((done ?? []).map((q) => q.quiz_date));
  const days = [...new Set((lessonDays ?? []).map((l) => l.lesson_date))]; // newest first, one per day

  let streak = 0;
  for (const day of days) {
    if (finished.has(day)) streak++;
    else if (day === today) continue; // today isn't over yet
    else break;
  }
  return streak;
}

// Monday–Friday of the week containing `today`, and whether the child finished each day.
export async function weekFor(childId: string, today: string) {
  const monday = new Date(`${mondayOf(today)}T00:00:00Z`);
  const dates = Array.from({ length: 5 }, (_, i) => {
    const x = new Date(monday);
    x.setUTCDate(monday.getUTCDate() + i);
    return x.toISOString().slice(0, 10);
  });

  const { data } = await db
    .from("quizzes")
    .select("quiz_date")
    .eq("child_id", childId)
    .not("finished_at", "is", null)
    .in("quiz_date", dates);
  const finished = new Set((data ?? []).map((q) => q.quiz_date));

  return dates.map((date, i) => ({ date, label: ["Mon", "Tue", "Wed", "Thu", "Fri"][i], lit: finished.has(date), isToday: date === today }));
}

// How many children in the class have finished today (numbers only, no names: see the privacy note).
export async function classLitToday(classId: string, today: string) {
  const { data: kids } = await db.from("people").select("id").eq("role", "child").eq("class_id", classId);
  const ids = (kids ?? []).map((k) => k.id);
  if (!ids.length) return { lit: 0, total: 0 };
  const { count } = await db
    .from("quizzes")
    .select("id", { count: "exact", head: true })
    .eq("quiz_date", today)
    .not("finished_at", "is", null)
    .in("child_id", ids);
  return { lit: count ?? 0, total: ids.length };
}

// This week's regulars: children who finished every lesson day this week so far (today only counts once
// it's done). First names only, A to Z, no scores: the only list other children see (privacy note).
export async function regularsThisWeek(classId: string, today: string): Promise<string[]> {
  const monday = mondayOf(today);
  const { data: lessonRows } = await db
    .from("lessons")
    .select("lesson_date")
    .eq("class_id", classId)
    .gte("lesson_date", monday)
    .lte("lesson_date", today);
  const days = [...new Set((lessonRows ?? []).map((l) => l.lesson_date))];
  if (!days.length) return [];

  const { data: kids } = await db.from("people").select("id, name").eq("role", "child").eq("class_id", classId);
  const { data: done } = await db
    .from("quizzes")
    .select("child_id, quiz_date")
    .in("quiz_date", days)
    .not("finished_at", "is", null)
    .in("child_id", (kids ?? []).map((k) => k.id));

  const byKid = new Map<string, Set<string>>();
  (done ?? []).forEach((q) => byKid.set(q.child_id, (byKid.get(q.child_id) ?? new Set()).add(q.quiz_date)));

  return (kids ?? [])
    .filter((k) => {
      const mine = byKid.get(k.id);
      return !!mine && days.every((d) => mine.has(d) || d === today);
    })
    .map((k) => k.name)
    .sort((a, b) => a.localeCompare(b));
}
