import "server-only";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

export const PICTURES = ["star", "kite", "fish", "sun", "leaf", "ball"] as const;
export type Picture = (typeof PICTURES)[number];

const MAX_TRIES = 5; // matches the wireframe: "5 tries left before a short wait"
const WAIT_MINUTES = 5;

// Turns a password or PIN into a bcrypt hash for the database. Same format as pgcrypto's crypt() in seed.sql.
export function hashSecret(secret: string): Promise<string> {
  return bcrypt.hash(secret, 10);
}

type CheckResult =
  | { ok: true }
  | { ok: false; reason: "wrong"; triesLeft: number }
  | { ok: false; reason: "locked"; minutesLeft: number }
  | { ok: false; reason: "not_set" };

// Checks a teacher password or a parent/child PIN, and counts wrong tries.
// After MAX_TRIES wrong in a row the person waits WAIT_MINUTES. A right answer resets the count.
export async function checkSecret(personId: string, secret: string, field: "password_hash" | "pin_hash"): Promise<CheckResult> {
  const { data: person, error } = await db
    .from("people")
    .select("password_hash, pin_hash, failed_tries, locked_until")
    .eq("id", personId)
    .single();
  if (error) throw new Error(`Could not load person: ${error.message}`);

  const hash: string | null = person[field];
  if (!hash) return { ok: false, reason: "not_set" };

  const lockedUntil = person.locked_until ? new Date(person.locked_until) : null;
  if (lockedUntil && lockedUntil > new Date()) {
    return { ok: false, reason: "locked", minutesLeft: Math.ceil((lockedUntil.getTime() - Date.now()) / 60000) };
  }

  if (await bcrypt.compare(secret, hash)) {
    if (person.failed_tries > 0 || lockedUntil) {
      await db.from("people").update({ failed_tries: 0, locked_until: null }).eq("id", personId);
    }
    return { ok: true };
  }

  const tries = person.failed_tries + 1;
  if (tries >= MAX_TRIES) {
    const until = new Date(Date.now() + WAIT_MINUTES * 60000).toISOString();
    await db.from("people").update({ failed_tries: 0, locked_until: until }).eq("id", personId);
    return { ok: false, reason: "locked", minutesLeft: WAIT_MINUTES };
  }
  await db.from("people").update({ failed_tries: tries }).eq("id", personId);
  return { ok: false, reason: "wrong", triesLeft: MAX_TRIES - tries };
}