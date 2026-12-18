import "server-only";
import { z } from "zod";
import { askJSON } from "@/lib/ai";
import { db } from "@/lib/db";
import { mondayOf } from "@/lib/days";
import { weekFor } from "@/lib/student";

// P7 · The parent's calm weekly report: how many days they practised, how each idea is going, and one
// thing to do at home. Never compares the child with classmates.

export type TopicStatus = "practising" | "getting" | "improved" | "steady";
export type Topic = { concept: string; conceptHi: string | null; status: TopicStatus };
export type WeekReport = {
  days: { date: string; label: string; lit: boolean; isToday: boolean }[];
  practised: number;
  topics: Topic[];
  tip: { en: string; hi: string } | null;
};

const ORDER: TopicStatus[] = ["practising", "getting", "improved", "steady"];

type AttemptRow = {
  is_correct: boolean;
  questions: { concept: string; stem: string; options: string[]; answer_index: number } | null;
};

export async function weekReport(child: { id: string; name: string; grade: number }, today: string): Promise<WeekReport> {
  const monday = mondayOf(today);
  const days = await weekFor(child.id, today);
  const practised = days.filter((d) => d.lit).length;

  // Every answer this week, with the idea (concept) each question tested.
  const { data: attempts } = await db
    .from("attempts")
    .select("is_correct, questions:question_id (concept, stem, options, answer_index)")
    .eq("child_id", child.id)
    .gte("answered_on", monday)
    .lte("answered_on", today)
    .returns<AttemptRow[]>();

  const concepts = [...new Set((attempts ?? []).map((a) => a.questions?.concept).filter(Boolean) as string[])];
  if (!concepts.length) return { days, practised, topics: [], tip: null };

  // How each idea is going, from the revision memory.
  const { data: items } = await db
    .from("review_items")
    .select("concept, status, right_streak")
    .eq("child_id", child.id)
    .in("concept", concepts);
  const byConcept = new Map((items ?? []).map((i) => [i.concept, i]));

  const statuses: { concept: string; status: TopicStatus }[] = concepts.map((concept) => {
    const item = byConcept.get(concept);
    const status: TopicStatus = !item ? "steady" : item.status === "learned" ? "improved" : item.right_streak > 0 ? "getting" : "practising";
    return { concept, status };
  });
  statuses.sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));
  const shown = statuses.slice(0, 4);

  // The AI's part (tip + Hindi names) is saved, and only rewritten when this picture changes.
  const basis = JSON.stringify(shown);
  const { data: saved } = await db.from("reports").select("body").eq("child_id", child.id).eq("week_start", monday).maybeSingle();
  const body = saved?.body as { basis?: string; ai?: boolean; tip_en?: string; tip_hi?: string; topics_hi?: string[] } | undefined;
  if (body?.basis === basis && body.ai && body.tip_en && body.tip_hi) {
    return { days, practised, topics: shown.map((t, i) => ({ ...t, conceptHi: body.topics_hi?.[i] ?? null })), tip: { en: body.tip_en, hi: body.tip_hi } };
  }

  const focus = shown[0];
  const example = (attempts ?? []).find((a) => a.questions?.concept === focus.concept && (focus.status === "steady" || !a.is_correct))?.questions;
  const first = child.name.split(" ")[0];

  let tipEn: string, tipHi: string, topicsHi: (string | null)[], ai = true;
  try {
    const out = await askJSON(
      `You write one short, warm tip for the parent of ${first}, a Grade ${child.grade} child in India.
This week ${first} ${focus.status === "practising" ? "is still practising" : focus.status === "getting" ? "is getting better at" : focus.status === "improved" ? "has improved at" : "is doing well with"}: "${focus.concept}".${example ? `
A quiz question on it: "${example.stem}" (right answer: "${example.options[example.answer_index]}").` : ""}
Write:
- "tip_en": ONE thing to do at home in under 30 words: a question to ask, or an everyday example to talk about (at dinner, in the kitchen, on the way to school). Use ${first}'s name. No worksheets, no extra tests, no comparing with other children.
- "tip_hi": the same tip in natural, simple Hindi (Devanagari), as a parent would say it.
- "topics_hi": these topic names in simple Hindi, same order: ${JSON.stringify(shown.map((t) => t.concept))}
Return JSON only: {"tip_en":"","tip_hi":"","topics_hi":[]}`,
      z.object({
        tip_en: z.string().min(10).max(260),
        tip_hi: z.string().min(5).max(400).refine((t) => /[\u0900-\u097F]/.test(t), "tip_hi must be in Hindi (Devanagari)"),
        topics_hi: z.array(z.string().min(1).max(80)).length(shown.length),
      }),
      { temperature: 0.6 },
    );
    tipEn = out.tip_en;
    tipHi = out.tip_hi;
    topicsHi = out.topics_hi;
  } catch (e) {
    // The AI is busy: a plain tip for now, written properly next time the report is opened.
    console.error("[weekReport] AI failed, using a simple tip:", e);
    ai = false;
    tipEn = `Ask ${first} to explain "${focus.concept}" to you in their own words. Explaining out loud helps more than extra worksheets.`;
    tipHi = `${first} से कहिए कि "${focus.concept}" को अपने शब्दों में आपको समझाएँ। बोलकर समझाना अतिरिक्त वर्कशीट से ज़्यादा मदद करता है।`;
    topicsHi = shown.map(() => null);
  }

  await db.from("reports").upsert(
    { child_id: child.id, week_start: monday, text_en: tipEn, text_hi: tipHi, body: { basis, ai, tip_en: tipEn, tip_hi: tipHi, topics_hi: topicsHi } },
    { onConflict: "child_id,week_start" },
  );
  return { days, practised, topics: shown.map((t, i) => ({ ...t, conceptHi: topicsHi[i] })), tip: { en: tipEn, hi: tipHi } };
}
