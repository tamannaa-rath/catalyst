import "server-only";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

export { PICTURES, type Picture } from "@/lib/pictures";

const MAX_TRIES = 5; // matches the wireframe: "5 tries left before a short wait"
const WAIT_MINUTES = 5;

// The one-time login code. Real SMS isn't wired up, so every demo phone uses this code.
export const DEMO_CODE = process.env.LOGIN_DEMO_CODE ?? "123456";

// Turns a password or PIN into a bcrypt hash for the database. Same format as pgcrypto's crypt() in seed.sql.
export function hashSecret(secret: string): Promise<string> {
  return bcrypt.hash(secret, 10);
}

export type CheckResult =
  | { ok: true }
  | { ok: false; reason: "wrong"; triesLeft: number }
  | { ok: false; reason: "locked"; minutesLeft: number }
  | { ok: false; reason: "not_set" };

type Row = { password_hash: string | null; pin_hash: string | null; secret_picture: string | null; failed_tries: number; locked_until: string | null };

// Runs one login check for a person and counts wrong tries: after MAX_TRIES wrong in a row they wait
// WAIT_MINUTES. A right answer resets the count. Used for passwords, PINs, picture + PIN, and login codes.
export async function attempt(personId: string, check: (row: Row) => Promise<boolean | "not_set">): Promise<CheckResult> {
  const { data: row, error } = await db
    .from("people")
    .select("password_hash, pin_hash, secret_picture, failed_tries, locked_until")
    .eq("id", personId)
    .single<Row>();
  if (error) throw new Error(`Could not load person: ${error.message}`);

  const lockedUntil = row.locked_until ? new Date(row.locked_until) : null;
  if (lockedUntil && lockedUntil > new Date()) {
    return { ok: false, reason: "locked", minutesLeft: Math.ceil((lockedUntil.getTime() - Date.now()) / 60000) };
  }

  const result = await check(row);
  if (result === "not_set") return { ok: false, reason: "not_set" };
  if (result) {
    if (row.failed_tries > 0 || lockedUntil) {
      await db.from("people").update({ failed_tries: 0, locked_until: null }).eq("id", personId);
    }
    return { ok: true };
  }

  const tries = row.failed_tries + 1;
  if (tries >= MAX_TRIES) {
    const until = new Date(Date.now() + WAIT_MINUTES * 60000).toISOString();
    await db.from("people").update({ failed_tries: 0, locked_until: until }).eq("id", personId);
    return { ok: false, reason: "locked", minutesLeft: WAIT_MINUTES };
  }
  await db.from("people").update({ failed_tries: tries }).eq("id", personId);
  return { ok: false, reason: "wrong", triesLeft: MAX_TRIES - tries };
}

// Checks a teacher password or a parent/child PIN.
export function checkSecret(personId: string, secret: string, field: "password_hash" | "pin_hash"): Promise<CheckResult> {
  return attempt(personId, async (row) => (row[field] ? bcrypt.compare(secret, row[field]!) : "not_set"));
}

// A child logs in with their secret picture AND their PIN. Both must be right.
export function checkChild(childId: string, picture: string, pin: string): Promise<CheckResult> {
  return attempt(childId, async (row) => {
    if (!row.pin_hash || !row.secret_picture) return "not_set";
    const pinOk = await bcrypt.compare(pin, row.pin_hash); // always run, so timing doesn't hint which part was wrong
    return pinOk && picture === row.secret_picture;
  });
}

// The one-time code step. Counts wrong codes the same way.
export function checkCode(personId: string, code: string): Promise<CheckResult> {
  return attempt(personId, async () => code.trim() === DEMO_CODE);
}

// Friendly wording for a failed check, as in the wireframes.
export function failMessage(r: Exclude<CheckResult, { ok: true }>, what: string): string {
  if (r.reason === "locked") return `Too many tries. Please wait ${r.minutesLeft} minute${r.minutesLeft === 1 ? "" : "s"} and try again.`;
  if (r.reason === "not_set") return `No ${what} is set up yet.`;
  return `That ${what} isn't right. ${r.triesLeft} ${r.triesLeft === 1 ? "try" : "tries"} left before a short wait.`;
}

// Turns what someone typed into the stored format: +91 and 10 digits.
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  const ten = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits.length === 11 && digits.startsWith("0") ? digits.slice(1) : digits;
  return /^[6-9]\d{9}$/.test(ten) ? `+91${ten}` : null;
}
