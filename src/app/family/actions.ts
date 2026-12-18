"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { checkChild, checkSecret, failMessage, hashSecret } from "@/lib/auth";
import { familySession } from "@/lib/family";
import { PICTURES } from "@/lib/pictures";
import { setActingChild } from "@/lib/session";

export type FamilyResult = { ok: true } | { ok: false; error: string; locked?: boolean };

const Pin = z.string().regex(/^\d{4}$/);

// Everything here only works on a logged-in parent's phone, and only for that parent's own children.
async function familyChild(childId: string) {
  const family = await familySession();
  const child = family?.children.find((c) => c.id === childId);
  return family && child ? { family, child } : null;
}

/* ---------- S2 · Child taps their secret picture + 4 numbers ---------- */

export async function childLogin(childId: string, picture: string, pin: string): Promise<FamilyResult> {
  const found = await familyChild(childId);
  if (!found) return { ok: false, error: "This phone isn't set up for that child." };
  if (!Pin.safeParse(pin).success) return { ok: false, error: "Type 4 numbers." };

  const result = await checkChild(childId, picture, pin);
  if (!result.ok) {
    if (result.reason === "not_set") return { ok: false, error: `${found.child.name} hasn't chosen a secret picture yet. Ask a grown-up.` };
    if (result.reason === "locked") return { ok: false, error: failMessage(result, "PIN"), locked: true };
    return { ok: false, error: `That's not it. ${result.triesLeft} ${result.triesLeft === 1 ? "try" : "tries"} left. Check your picture and numbers.` };
  }
  await setActingChild(found.family.session.id, childId);
  return { ok: true };
}

/* ---------- S2b · Forgot: a grown-up's PIN, then the child picks a new picture + PIN ---------- */

export async function checkParentPin(pin: string): Promise<FamilyResult> {
  const family = await familySession();
  if (!family) return { ok: false, error: "Log in as the parent first." };
  const result = await checkSecret(family.session.owner.id, pin, "pin_hash");
  if (!result.ok) return { ok: false, error: result.reason === "wrong" ? `That's not the parent PIN. ${result.triesLeft} ${result.triesLeft === 1 ? "try" : "tries"} left.` : failMessage(result, "parent PIN"), locked: result.reason === "locked" };
  return { ok: true };
}

export async function resetChildLogin(childId: string, parentPin: string, picture: string, pin: string): Promise<FamilyResult> {
  const found = await familyChild(childId);
  if (!found) return { ok: false, error: "This phone isn't set up for that child." };
  if (!(PICTURES as readonly string[]).includes(picture)) return { ok: false, error: "Pick a picture." };
  if (!Pin.safeParse(pin).success) return { ok: false, error: "Choose 4 numbers." };

  // Check the parent PIN again here, so this step can't be reached without it.
  const parent = await checkSecret(found.family.session.owner.id, parentPin, "pin_hash");
  if (!parent.ok) return { ok: false, error: "The parent PIN didn't match. Start again." };

  const { error } = await db
    .from("people")
    .update({ secret_picture: picture, pin_hash: await hashSecret(pin), failed_tries: 0, locked_until: null })
    .eq("id", childId)
    .eq("parent_id", found.family.session.owner.id);
  if (error) return { ok: false, error: "Couldn't save. Please try again." };

  await setActingChild(found.family.session.id, childId); // streaks and progress stay: only the login changed
  return { ok: true };
}

/* ---------- P10 · Switching back to the parent needs the parent PIN ---------- */

export async function backToParent(pin: string): Promise<FamilyResult> {
  const check = await checkParentPin(pin);
  if (!check.ok) return check;
  const family = await familySession();
  await setActingChild(family!.session.id, null);
  return { ok: true };
}
