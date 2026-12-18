import "server-only";
import { db } from "@/lib/db";

export type ClassRow = { id: string; name: string; grade: number };
export type LessonRow = {
  id: string;
  topic: string;
  lesson_date: string;
  question_count: number;
  difficulty: "easy" | "medium" | "hard";
  share_code: string;
  teacher_id: string;
  document_ids: string[] | null;
  status: "writing" | "ready" | "failed";
  writing_since: string | null;
  classes: ClassRow;
};
export type QuestionRow = {
  id: string;
  stem: string;
  options: string[];
  answer_index: number;
  why: string;
  concept: string;
  mistakes: Record<string, string>;
  edited: boolean;
  checked: boolean;
  verifier_note: string | null;
  source_doc_id: string | null;
  source_page: number | null;
};

export async function teacherClasses(teacherId: string): Promise<ClassRow[]> {
  const { data, error } = await db.from("classes").select("id, name, grade").eq("teacher_id", teacherId).order("grade");
  if (error) throw new Error(`Could not load classes: ${error.message}`);
  return data;
}

// A lesson only if this teacher made it. Anything else (bad id, someone else's) comes back as null.
export async function teacherLesson(lessonId: string, teacherId: string): Promise<LessonRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(lessonId)) return null;
  const { data, error } = await db
    .from("lessons")
    .select("id, topic, lesson_date, question_count, difficulty, share_code, teacher_id, document_ids, status, writing_since, classes:class_id (id, name, grade)")
    .eq("id", lessonId)
    .eq("teacher_id", teacherId)
    .maybeSingle<LessonRow>();
  if (error) throw new Error(`Could not load lesson: ${error.message}`);
  return data;
}

// Questions take about a minute. Still "writing" after 6 minutes means the server stopped partway.
export const STUCK_AFTER_MS = 6 * 60 * 1000;
export function lessonState(l: Pick<LessonRow, "status" | "writing_since">): "writing" | "ready" | "failed" {
  if (l.status === "writing" && l.writing_since && Date.now() - new Date(l.writing_since).getTime() > STUCK_AFTER_MS) return "failed";
  return l.status;
}

export async function lessonQuestions(lessonId: string): Promise<QuestionRow[]> {
  const { data, error } = await db
    .from("questions")
    .select("id, stem, options, answer_index, why, concept, mistakes, edited, checked, verifier_note, source_doc_id, source_page")
    .eq("lesson_id", lessonId)
    .order("created_at")
    .order("id");
  if (error) throw new Error(`Could not load questions: ${error.message}`);
  return data as QuestionRow[];
}

// "Ms. Rao" → "MR", like the avatar in the wireframes.
export const initials = (name: string) =>
  name
    .split(/[\s.]+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

// Titles of a lesson's chapters, for "From Ch 3 Plants · p.12" labels.
export async function docTitles(ids: string[] | null): Promise<Record<string, string>> {
  if (!ids?.length) return {};
  const { data } = await db.from("documents").select("id, title").in("id", ids);
  return Object.fromEntries((data ?? []).map((d) => [d.id, d.title]));
}
