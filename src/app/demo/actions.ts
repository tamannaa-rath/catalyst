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

/* ---------- Replay Neha's first-time setup (P2 → P6) ---------- */

const DEMO_PARENT_PHONE = "+919876543210";
const DEMO_CHILDREN = ["Riya", "Arjun", "Meera"];

// Puts the demo family back to "never logged in": no consent, no parent PIN, children unconfirmed with no
// picture or PIN, and Neha logged out everywhere. Quiz history and streaks are kept.
export async function replayParentSetup() {
  const { data: parent } = await db.from("people").select("id").eq("phone", DEMO_PARENT_PHONE).eq("role", "parent").maybeSingle();
  if (!parent) return;
  await db.from("people").update({ consent_at: null, pin_hash: null, failed_tries: 0, locked_until: null }).eq("id", parent.id);
  await db
    .from("people")
    .update({ parent_id: parent.id, parent_confirmed: false, secret_picture: null, pin_hash: null, failed_tries: 0, locked_until: null })
    .eq("role", "child")
    .in("name", DEMO_CHILDREN);
  await db.from("sessions").delete().eq("person_id", parent.id);
  refresh();
}
