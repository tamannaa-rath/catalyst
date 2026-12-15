import { connection } from "next/server";
import { askJSON } from "@/lib/ai";
import { QuizSchema } from "@/lib/schemas";

export async function GET() {
  await connection();

  try {
    const quiz = await askJSON(
      `Write 2 multiple-choice questions for Grade 7 students in India on photosynthesis.
Each has 4 options with exactly one correct. Use simple English.
Return JSON only:
{"questions":[{"stem":"","options":["","","",""],"answer_index":0,"why":"","concept":"","source_page":null,"mistakes":{"1":"","2":"","3":""}}]}`,
      QuizSchema
    );
    return Response.json(quiz);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}