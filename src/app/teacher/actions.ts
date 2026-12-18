"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, getToday } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { COUNTS, LEVELS, makeShareCode, split, verifyQuestions, writeQuestions, type Level } from "@/lib/quiz";
import { lessonQuestions, teacherClasses, teacherLesson } from "@/lib/teacher";

export type FormState = { error?: string };

const BUSY_MESSAGE = "Catalyst couldn't write the questions just now. Please try again in a minute.";

/* ---------- T4: log today's lesson and make the quiz ---------- */

const LessonInput = z.object({
  classId: z.uuid({ error: "Choose a class first." }),
  topic: z
    .string()
    .trim()
    .min(3, { error: "Write a line about what you taught." })
    .max(500, { error: "Keep the topic under 500 characters." }),
  count: z.coerce.number().pipe(z.literal([...COUNTS])),
  level: z.enum(LEVELS.map((l) => l.value) as [Level, ...Level[]], { error: "Pick a difficulty." }),
});

export async function createLesson(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireRole("teacher");

  const input = LessonInput.safeParse(Object.fromEntries(formData));
  if (!input.success) return { error: input.error.issues[0].message };
  const { classId, topic, count, level } = input.data;

  const cls = (await teacherClasses(me.id)).find((c) => c.id === classId);
  if (!cls) return { error: "That class isn't one of yours." };

  let questions;
  try {
    const drafts = await writeQuestions({ grade: cls.grade, topic, level, n: split(count).today });
    questions = await verifyQuestions(cls.grade, topic, drafts); // second AI pass checks and fixes them
  } catch (e) {
    console.error("[createLesson] AI failed:", e);
    return { error: BUSY_MESSAGE };
  }

  // Share codes are random, so on the rare clash with an existing one, try another.
  const today = await getToday();
  let lessonId: string | null = null;
  for (let attempt = 0; attempt < 5 && !lessonId; attempt++) {
    const { data, error } = await db
      .from("lessons")
      .insert({
        class_id: cls.id,
        teacher_id: me.id,
        topic,
        lesson_date: today,
        question_count: count,
        difficulty: level,
        share_code: makeShareCode(cls.grade),
      })
      .select("id")
      .single();
    if (data) lessonId = data.id;
    else if (error?.code !== "23505") return { error: `Could not save the lesson: ${error?.message}` };
  }
  if (!lessonId) return { error: "Could not make a share link. Please try again." };

  const { error: qError } = await db.from("questions").insert(
    questions.map((q) => ({ ...q, class_id: cls.id, lesson_id: lessonId, origin: "lesson" })),
  );
  if (qError) {
    await db.from("lessons").delete().eq("id", lessonId); // don't leave a lesson with no questions
    return { error: `Could not save the questions: ${qError.message}` };
  }

  redirect(`/teacher/lessons/${lessonId}`); // T6: quiz ready
}

/* ---------- T7: edit one question ---------- */

const EditInput = z.object({
  questionId: z.uuid(),
  stem: z.string().trim().min(5, { error: "The question is too short." }).max(400),
  options: z
    .array(z.string().trim().min(1, { error: "Fill in all 4 options." }).max(150))
    .length(4)
    .refine((o) => new Set(o.map((x) => x.toLowerCase())).size === 4, { error: "Each option must be different." }),
  answerIndex: z.coerce.number().int().min(0).max(3),
  why: z.string().trim().min(3, { error: "Add a line on why the answer is right." }).max(400),
});

export type EditState = { error?: string; saved?: number };

export async function saveQuestion(lessonId: string, _prev: EditState, formData: FormData): Promise<EditState> {
  const me = await requireRole("teacher");
  if (!(await teacherLesson(lessonId, me.id))) return { error: "That quiz isn't yours." };

  const input = EditInput.safeParse({
    questionId: formData.get("questionId"),
    stem: formData.get("stem"),
    options: formData.getAll("option"),
    answerIndex: formData.get("answerIndex"),
    why: formData.get("why"),
  });
  if (!input.success) return { error: input.error.issues[0].message };
  const { questionId, stem, options, answerIndex, why } = input.data;

  const current = (await lessonQuestions(lessonId)).find((q) => q.id === questionId);
  if (!current) return { error: "That question isn't in this quiz." };

  // Keep a "what this mistake means" note only if that wrong option and the answer are unchanged.
  const mistakes: Record<string, string> = {};
  if (answerIndex === current.answer_index) {
    for (const [i, note] of Object.entries(current.mistakes)) {
      if (options[Number(i)] === current.options[Number(i)]) mistakes[i] = note;
    }
  }

  const { error } = await db
    .from("questions")
    .update({ stem, options, answer_index: answerIndex, why, mistakes, edited: true, verifier_note: null })
    .eq("id", questionId)
    .eq("lesson_id", lessonId);
  if (error) return { error: `Could not save: ${error.message}` };

  refresh();
  return { saved: Date.now() };
}

/* ---------- T7: replace one question with a fresh one ---------- */

export async function replaceQuestion(lessonId: string, questionId: string): Promise<{ error?: string }> {
  const me = await requireRole("teacher");
  const lesson = await teacherLesson(lessonId, me.id);
  if (!lesson) return { error: "That quiz isn't yours." };

  const all = await lessonQuestions(lessonId);
  if (!all.some((q) => q.id === questionId)) return { error: "That question isn't in this quiz." };

  let fresh;
  try {
    const drafts = await writeQuestions({
      grade: lesson.classes.grade,
      topic: lesson.topic,
      level: lesson.difficulty,
      n: 1,
      avoid: all.map((q) => q.stem),
    });
    [fresh] = await verifyQuestions(lesson.classes.grade, lesson.topic, drafts);
  } catch (e) {
    console.error("[replaceQuestion] AI failed:", e);
    return { error: BUSY_MESSAGE };
  }

  // Update in place so the question keeps its number in the list.
  const { error } = await db
    .from("questions")
    .update({ ...fresh, edited: false })
    .eq("id", questionId)
    .eq("lesson_id", lessonId);
  if (error) return { error: `Could not save: ${error.message}` };

  refresh();
  return {};
}
