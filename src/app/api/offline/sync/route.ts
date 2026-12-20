import { connection } from "next/server";
import { z } from "zod";
import { markFinished, saveAnswer } from "@/lib/answers";
import { db, getToday } from "@/lib/db";
import { daysBetween } from "@/lib/days";
import { tokenOk } from "@/lib/offlinePack";
import type { Person } from "@/lib/session";
import { loadQuiz } from "@/lib/student";

// POST: answers played offline, sent once the phone has signal again. Works whoever is logged in on the
// phone (or nobody): each quiz carries the token it was downloaded with, so answers can only go to that child.
const Body = z.object({
  quizzes: z
    .array(
      z.object({
        childId: z.uuid(),
        quizId: z.uuid(),
        token: z.string().max(100),
        answers: z.array(z.object({ questionId: z.uuid(), chosen: z.number().int().min(0).max(3) })).max(30),
        finished: z.boolean(),
      }),
    )
    .max(10),
});

// Answers sent in more than this many days after the quiz day are too late to count.
const LATE_DAYS = 3;

export async function POST(req: Request) {
  await connection();
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Bad request" }, { status: 400 });
  const today = await getToday();

  const results = [];
  for (const item of parsed.data.quizzes) {
    if (!tokenOk(item.childId, item.quizId, item.token)) {
      results.push({ quizId: item.quizId, status: "rejected" as const });
      continue;
    }
    const { data: child } = await db
      .from("people")
      .select("id, role, name, phone, class_id, parent_id")
      .eq("id", item.childId)
      .maybeSingle<Person>();
    const quiz = child ? await loadQuiz(child.id, item.quizId) : null;
    if (!child || !quiz) {
      results.push({ quizId: item.quizId, status: "rejected" as const });
      continue;
    }
    if (daysBetween(quiz.quiz_date, today) > LATE_DAYS) {
      results.push({ quizId: item.quizId, status: "too_late" as const });
      continue;
    }

    const inQuiz = new Set(quiz.questions.map((q) => q.id));
    for (const a of item.answers) {
      if (inQuiz.has(a.questionId)) await saveAnswer(child, quiz.id, a.questionId, a.chosen, quiz.quiz_date, today);
    }
    let finished = !!quiz.finished_at;
    if (item.finished && !finished) {
      const after = await loadQuiz(child.id, quiz.id);
      if (after && after.questions.every((q) => q.answered)) {
        await markFinished(quiz.id);
        finished = true;
      }
    }
    results.push({ quizId: item.quizId, status: "saved" as const, finished });
  }
  return Response.json({ results }, { headers: { "cache-control": "no-store" } });
}
