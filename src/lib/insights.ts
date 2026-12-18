import "server-only";
import { z } from "zod";
import { askJSON } from "@/lib/ai";
import { db } from "@/lib/db";

export type Missed = { number: number; stem: string; right: string; wrongRate: number; commonWrong: string | null; note: string | null };
export type InsightBody = {
  lit: number;
  size: number;
  avgSeconds: number | null;
  missed: Missed | null;
  reteach: string | null;
  opener: string | null;
  ai: boolean; // false if the AI couldn't write the reteach note; it's tried again next time
};

/* ---------- Which day is "yesterday" for a class ---------- */

// The most recent day before today that this class had a lesson (so Monday's summary shows Friday).
export async function lastLessonDay(classId: string, today: string): Promise<string | null> {
  const { data } = await db
    .from("lessons")
    .select("lesson_date")
    .eq("class_id", classId)
    .eq("status", "ready")
    .lt("lesson_date", today)
    .order("lesson_date", { ascending: false })
    .limit(1);
  return data?.[0]?.lesson_date ?? null;
}

/* ---------- Numbers for one class on one day ---------- */

async function classKids(classId: string) {
  const { data } = await db.from("people").select("id, name, parent_id").eq("role", "child").eq("class_id", classId).order("name");
  return data ?? [];
}

export async function dayStats(classId: string, day: string) {
  const kids = await classKids(classId);
  const { data: quizzes } = await db
    .from("quizzes")
    .select("id, child_id, finished_at")
    .eq("quiz_date", day)
    .in("child_id", kids.map((k) => k.id));
  const finished = (quizzes ?? []).filter((q) => q.finished_at);
  return { kids, quizzes: quizzes ?? [], finished, lit: finished.length, size: kids.length };
}

/* ---------- The next-morning summary ---------- */

export async function classInsight(classId: string, grade: number, day: string): Promise<InsightBody> {
  const { data: saved } = await db.from("insights").select("body").eq("class_id", classId).eq("for_date", day).maybeSingle();
  if (saved && (saved.body as InsightBody).ai) return saved.body as InsightBody;

  const body = await buildInsight(classId, grade, day);
  await db.from("insights").upsert({ class_id: classId, for_date: day, body }, { onConflict: "class_id,for_date" });
  return body;
}

async function buildInsight(classId: string, grade: number, day: string): Promise<InsightBody> {
  const { quizzes, finished, lit, size } = await dayStats(classId, day);

  const { data: attempts } = quizzes.length
    ? await db
        .from("attempts")
        .select("quiz_id, question_id, chosen_index, is_correct, answered_at")
        .in("quiz_id", quizzes.map((q) => q.id))
    : { data: [] as { quiz_id: string; question_id: string; chosen_index: number; is_correct: boolean; answered_at: string }[] };
  const all = attempts ?? [];

  // Average time: first answer to last answer, for children who finished.
  const times = finished
    .map((q) => all.filter((a) => a.quiz_id === q.id).map((a) => new Date(a.answered_at).getTime()))
    .filter((t) => t.length > 1)
    .map((t) => (Math.max(...t) - Math.min(...t)) / 1000);
  const avgSeconds = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : null;

  // The question from that day's lesson that most children got wrong.
  const { data: lesson } = await db
    .from("lessons")
    .select("id")
    .eq("class_id", classId)
    .eq("status", "ready")
    .eq("lesson_date", day)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data: lessonQs } = lesson
    ? await db.from("questions").select("id, stem, options, answer_index, mistakes, created_at").eq("lesson_id", lesson.id).order("created_at")
    : { data: [] as { id: string; stem: string; options: string[]; answer_index: number; mistakes: Record<string, string> }[] };

  let missed: Missed | null = null;
  (lessonQs ?? []).forEach((q, i) => {
    const tries = all.filter((a) => a.question_id === q.id);
    const wrong = tries.filter((a) => !a.is_correct);
    if (!wrong.length) return;
    const rate = wrong.length / tries.length;
    if (missed && rate <= missed.wrongRate) return;
    // The wrong answer picked most often, and what picking it suggests.
    const counts = new Map<number, number>();
    wrong.forEach((a) => counts.set(a.chosen_index, (counts.get(a.chosen_index) ?? 0) + 1));
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const options = q.options as string[];
    missed = {
      number: i + 1,
      stem: q.stem,
      right: options[q.answer_index],
      wrongRate: rate,
      commonWrong: options[top] ?? null,
      note: (q.mistakes as Record<string, string>)[String(top)] ?? null,
    };
  });

  if (!missed) return { lit, size, avgSeconds, missed: null, reteach: null, opener: null, ai: true };

  // The AI turns the most-missed question into a 2-minute reteach and a question to open class with.
  const m = missed as Missed;
  try {
    const { reteach, opener } = await askJSON(
      `Grade ${grade}, India. Yesterday's quiz: ${Math.round(m.wrongRate * 100)}% of children who answered got this wrong.
Question: "${m.stem}"
Right answer: "${m.right}". Most common wrong answer: "${m.commonWrong}".${m.note ? `\nWhat that wrong answer suggests: ${m.note}` : ""}
Write for the class teacher:
- "reteach": ONE sentence (under 25 words) on what the children mixed up, starting "Many" or "Most of the class".
- "opener": ONE short question the teacher can ask aloud to open class and fix it, using an everyday Indian example. No quote marks.
Return JSON only: {"reteach":"","opener":""}`,
      z.object({ reteach: z.string().min(10).max(220), opener: z.string().min(10).max(200) }),
      { temperature: 0.5 },
    );
    return { lit, size, avgSeconds, missed: m, reteach, opener: opener.replace(/^["“]|["”]$/g, ""), ai: true };
  } catch (e) {
    console.error("[classInsight] AI failed, showing numbers only:", e);
    return { lit, size, avgSeconds, missed: m, reteach: null, opener: null, ai: false };
  }
}

/* ---------- Not practised lately (private to the teacher) ---------- */

// Children with no finished quiz on any of the class's last 3 lesson days up to `day`.
export async function notPractised(classId: string, day: string) {
  const { data: days } = await db
    .from("lessons")
    .select("lesson_date")
    .eq("class_id", classId)
    .eq("status", "ready")
    .lte("lesson_date", day)
    .order("lesson_date", { ascending: false })
    .limit(20);
  const last3 = [...new Set((days ?? []).map((d) => d.lesson_date))].slice(0, 3);
  if (last3.length < 3) return [];

  const kids = await classKids(classId);
  const { data: done } = await db
    .from("quizzes")
    .select("child_id")
    .in("quiz_date", last3)
    .not("finished_at", "is", null)
    .in("child_id", kids.map((k) => k.id));
  const practised = new Set((done ?? []).map((d) => d.child_id));
  const missing = kids.filter((k) => !practised.has(k.id));

  const parentIds = [...new Set(missing.map((k) => k.parent_id).filter(Boolean))] as string[];
  const { data: parents } = parentIds.length
    ? await db.from("people").select("id, phone").in("id", parentIds)
    : { data: [] as { id: string; phone: string | null }[] };
  const phone = new Map((parents ?? []).map((p) => [p.id, p.phone]));

  return missing.map((k) => ({ id: k.id, name: k.name, parentPhone: k.parent_id ? phone.get(k.parent_id) ?? null : null }));
}
