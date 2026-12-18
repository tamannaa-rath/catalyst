import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";

// Real logins. The browser keeps a random token in a cookie; the database stores only its hash, so a
// leaked database can't be used to log in. On a family phone the session belongs to the parent, and
// acting_child_id says which child is using the phone right now.

const COOKIE = "catalyst_session";
const READY_DAYS = 30; // stay logged in for a month
const PENDING_MINUTES = 15; // time to finish the code / password step

export type Role = "teacher" | "parent" | "child";
export type Person = { id: string; role: Role; name: string; phone: string | null; class_id: string | null; parent_id: string | null };
export type Stage = "password" | "code" | "new_password" | "ready";
export type Session = { id: string; stage: Stage; resetting: boolean; owner: Person; acting: Person | null };

const PERSON = "id, role, name, phone, class_id, parent_id";
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/* ---------- Reading the session ---------- */

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const { data } = await db
    .from("sessions")
    .select("id, stage, resetting, expires_at, acting_child_id, person_id")
    .eq("token_hash", hash(token))
    .maybeSingle();
  if (!data || new Date(data.expires_at) < new Date()) return null;

  const ids = [data.person_id, data.acting_child_id].filter(Boolean) as string[];
  const { data: people } = await db.from("people").select(PERSON).in("id", ids);
  const owner = people?.find((p) => p.id === data.person_id) as Person | undefined;
  if (!owner) return null;
  const acting = (people?.find((p) => p.id === data.acting_child_id) as Person | undefined) ?? null;
  return { id: data.id, stage: data.stage as Stage, resetting: data.resetting, owner, acting };
}

// Who is using the app right now: the child on a family phone if one is logged in, otherwise the owner.
export async function getMe(): Promise<Person | null> {
  const s = await getSession();
  if (!s || s.stage !== "ready") return null;
  return s.acting ?? s.owner;
}

// Anyone who isn't the right role goes to the login screen (or, on a family phone, to the right place).
export async function requireRole(role: Role): Promise<Person> {
  const me = await getMe();
  if (me?.role === role) return me;
  if (me?.role === "parent" && role === "child") redirect("/parent");
  if (me?.role === "child" && role === "parent") redirect("/switch");
  redirect("/login");
}

/* ---------- Changing the session ---------- */

export async function startSession(personId: string, stage: Stage) {
  await endSession(); // never carry an old login into a new one
  const token = randomBytes(32).toString("base64url");
  const minutes = stage === "ready" ? READY_DAYS * 24 * 60 : PENDING_MINUTES;
  const { error } = await db.from("sessions").insert({
    token_hash: hash(token),
    person_id: personId,
    stage,
    expires_at: new Date(Date.now() + minutes * 60000).toISOString(),
  });
  if (error) throw new Error(`Could not start session: ${error.message}`);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: READY_DAYS * 24 * 60 * 60,
  });
}

export async function setStage(sessionId: string, stage: Stage, resetting = false) {
  const minutes = stage === "ready" ? READY_DAYS * 24 * 60 : PENDING_MINUTES;
  await db
    .from("sessions")
    .update({ stage, resetting, expires_at: new Date(Date.now() + minutes * 60000).toISOString() })
    .eq("id", sessionId);
}

export async function setActingChild(sessionId: string, childId: string | null) {
  await db.from("sessions").update({ acting_child_id: childId }).eq("id", sessionId);
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.from("sessions").delete().eq("token_hash", hash(token));
  jar.delete(COOKIE);
}

// Only our own pages are allowed as a "go back to" address after logging in.
export function safeNext(next: unknown): string | null {
  return typeof next === "string" && /^\/(q|teacher|student|parent)(\/[\w\-/[\]]*)?$/.test(next) ? next : null;
}
