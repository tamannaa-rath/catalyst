"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { checkCode, checkSecret, failMessage, hashSecret, normalizePhone } from "@/lib/auth";
import { endSession, getSession, safeNext, setStage, startSession } from "@/lib/session";

export type LoginState = { error?: string; unknown?: boolean };

const withNext = (path: string, next: string | null) => (next ? `${path}?next=${encodeURIComponent(next)}` : path);
const homeFor = (role: string) => (role === "teacher" ? "/teacher" : role === "parent" ? "/parent" : "/login");

/* ---------- 1 · Phone number: decide the route ---------- */

export async function submitPhone(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  const next = safeNext(formData.get("next"));
  if (!phone) return { error: "Type a 10-digit mobile number." };

  // Only parents and teachers log in with a phone. Children log in on a parent's phone.
  const { data: person } = await db
    .from("people")
    .select("id, role, password_hash")
    .eq("phone", phone)
    .in("role", ["teacher", "parent"])
    .maybeSingle();
  if (!person) return { unknown: true };

  // Returning teacher → password. New teacher or parent → one-time code.
  if (person.role === "teacher" && person.password_hash) {
    await startSession(person.id, "password");
    redirect(withNext("/login/password", next));
  }
  await startSession(person.id, "code");
  redirect(withNext("/login/code", next));
}

/* ---------- 2 · One-time code ---------- */

export async function submitCode(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const s = await getSession();
  if (!s || s.stage !== "code") redirect("/login");
  const next = safeNext(formData.get("next"));

  const result = await checkCode(s.owner.id, String(formData.get("code") ?? ""));
  if (!result.ok) return { error: failMessage(result, "code") };

  if (s.owner.role === "teacher") {
    // New teacher, or "forgot password": choose a password next.
    await setStage(s.id, "new_password", s.resetting);
    redirect(withNext("/login/new-password", next));
  }
  await setStage(s.id, "ready");
  redirect(next ?? homeFor(s.owner.role));
}

/* ---------- T2b · Returning teacher's password ---------- */

export async function submitPassword(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const s = await getSession();
  if (!s || s.stage !== "password") redirect("/login");
  const next = safeNext(formData.get("next"));

  const result = await checkSecret(s.owner.id, String(formData.get("password") ?? ""), "password_hash");
  if (!result.ok) return { error: failMessage(result, "password") };

  await setStage(s.id, "ready");
  redirect(next ?? "/teacher");
}

export async function forgotPassword(formData: FormData) {
  const s = await getSession();
  if (!s || s.stage !== "password") redirect("/login");
  await setStage(s.id, "code", true); // a code proves it's their phone, then they choose a new password
  redirect(withNext("/login/code", safeNext(formData.get("next"))));
}

/* ---------- T2a · Create (or reset) a teacher password ---------- */

export async function submitNewPassword(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const s = await getSession();
  if (!s || s.stage !== "new_password") redirect("/login");
  const pw1 = String(formData.get("pw1") ?? "");
  const pw2 = String(formData.get("pw2") ?? "");
  if (pw1.length < 8) return { error: "Use at least 8 characters." };
  if (!/[a-z]/i.test(pw1) || !/\d/.test(pw1)) return { error: "Use at least one letter and one number." };
  if (pw1.length > 128) return { error: "That's too long. Use 128 characters or fewer." };
  if (pw1 !== pw2) return { error: "The two passwords don't match." };

  const { error } = await db
    .from("people")
    .update({ password_hash: await hashSecret(pw1), failed_tries: 0, locked_until: null })
    .eq("id", s.owner.id);
  if (error) return { error: "Couldn't save your password. Please try again." };

  await setStage(s.id, "ready");
  redirect(withNext("/login/welcome", safeNext(formData.get("next"))));
}

/* ---------- Start again / log out ---------- */

export async function startOver() {
  await endSession();
  redirect("/login");
}

export async function logOut() {
  await endSession();
  redirect("/login");
}
