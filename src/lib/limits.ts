import "server-only";
import { db } from "@/lib/db";

// Daily limits on AI-backed actions, per person, so a public demo can't use up the Gemini quota.
// Generous for a real teacher; a script hammering the demo hits them fast.
export const LIMITS = {
  lesson: 25, // make a quiz (writes + checks questions)
  replace: 60, // replace one question
  board: 25, // read a board photo
  upload: 20, // add a chapter
} as const;
export type Kind = keyof typeof LIMITS;

// Records one use and says whether it's allowed. Counts the last 24 hours (real time, not the demo clock).
export async function allowAI(personId: string, kind: Kind): Promise<boolean> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await db
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("person_id", personId)
    .eq("kind", kind)
    .gte("created_at", since);
  if ((count ?? 0) >= LIMITS[kind]) return false;
  await db.from("ai_usage").insert({ person_id: personId, kind });
  return true;
}

export const LIMIT_MESSAGE = "You've reached today's limit for this. It resets in 24 hours.";
