import "server-only";
import { z } from "zod";
import { askJSON } from "@/lib/ai";
import { QuestionSchema, type Question } from "@/lib/schemas";

/* ---------- Settings the screens show ---------- */

export const QUIZ_OPENS = "4:00 PM";
export const QUIZ_CLOSES = "9 PM";

export const COUNTS = [5, 10, 15] as const;
export type Count = (typeof COUNTS)[number];

// The teacher sees Easy / Mixed / Hard; the database stores easy / medium / hard.
export const LEVELS = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Mixed" },
  { value: "hard", label: "Hard" },
] as const;
export type Level = (typeof LEVELS)[number]["value"];
export const levelLabel = (v: string) => LEVELS.find((l) => l.value === v)?.label ?? v;

// How a quiz splits between today's topic and revision picked per child (from the wireframe):
// 5 → 3 + 2, 10 → 6 + 4, 15 → 9 + 6.
export function split(count: number) {
  const today = count >= 10 ? Math.round(count * 0.6) : 3;
  return { today, revision: count - today };
}

/* ---------- Share codes like G7-B3NV ---------- */

const CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I/L: easy to read out loud

export function makeShareCode(grade: number) {
  let code = "";
  for (let i = 0; i < 4; i++) code += CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)];
  return `G${grade}-${code}`;
}

/* ---------- Asking the AI ---------- */

const SYSTEM = `You write short multiple-choice quiz questions for school children in India (CBSE/NCERT style).
Rules:
- Simple English a child of the given grade reads easily. Short sentences. Indian names, food and places are welcome.
- Exactly 4 options, exactly ONE correct. Wrong options must be believable: use the mistakes children of this age really make.
- Keep every option SHORT: 1–4 words, at most 30 characters (they appear on small buttons and, later, on game doors). Put any detail in the question, not the options.
- No "all of the above", "none of the above", or trick wording. No negatives like "Which is NOT…" unless needed.
- "why": one or two friendly sentences explaining the right answer, written to the child.
- "concept": a short, reusable label for the idea being tested (3–6 words, e.g. "Chlorophyll absorbs sunlight"). Questions testing the same idea must use the same label.
- "mistakes": for each WRONG option, keyed by its index ("0"–"3"), one short sentence on what choosing it suggests the child misunderstood. Do not include the correct index.
- "source_page": null.
- Every question must be different from the others and from any listed as "already used".`;

const DIFFICULTY: Record<Level, string> = {
  easy: "Easy: recall of the main facts from the lesson.",
  medium: "Mixed: some recall, some 'why' and simple application questions.",
  hard: "Hard: mostly application and reasoning, still within the grade's syllabus.",
};

type Ask = { grade: number; topic: string; level: Level; n: number; avoid?: string[] };

export async function writeQuestions({ grade, topic, level, n, avoid = [] }: Ask): Promise<Question[]> {
  const prompt = `Grade ${grade}. Today the teacher taught: """${topic.trim()}"""
Difficulty: ${DIFFICULTY[level]}
Write exactly ${n} question${n === 1 ? "" : "s"} on what was taught today.
${avoid.length ? `Already used (write different ones):\n${avoid.map((s) => `- ${s}`).join("\n")}\n` : ""}
Return JSON only, in this shape:
{"questions":[{"stem":"","options":["","","",""],"answer_index":0,"why":"","concept":"","source_page":null,"mistakes":{"1":"","2":"","3":""}}]}`;

  const schema = z.object({
    questions: z
      .array(
        QuestionSchema.refine((q) => new Set(q.options.map((o) => o.trim().toLowerCase())).size === 4, "options must all be different")
          .refine((q) => q.options.every((o) => o.trim().length <= 40), "every option must be 1–4 words (40 characters at most)"),
      )
      .length(n),
  });

  const { questions } = await askJSON(prompt, schema, { system: SYSTEM, temperature: 0.6 });
  return questions.map(shuffle);
}

// The AI likes putting the answer first. Shuffle the options and carry the answer and mistakes along.
function shuffle(q: Question): Question {
  const order = [0, 1, 2, 3]; // order[newIndex] = oldIndex
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const mistakes: Record<string, string> = {};
  order.forEach((oldIdx, newIdx) => {
    const note = q.mistakes[String(oldIdx)];
    if (oldIdx !== q.answer_index && note) mistakes[String(newIdx)] = note;
  });
  return {
    ...q,
    options: order.map((i) => q.options[i].trim()),
    answer_index: order.indexOf(q.answer_index),
    mistakes,
  };
}
