"use server";

import { refresh } from "next/cache";
import { db, getToday } from "@/lib/db";
import { nextSchoolDay } from "@/lib/days";

/* ---------- Demo clock: jump to the next school day ---------- */

export async function nextDay() {
  const next = nextSchoolDay(await getToday());
  const { error } = await db.from("settings").update({ value: next }).eq("key", "demo_today");
  if (error) throw new Error(`Could not move the demo clock: ${error.message}`);
  refresh();
}
