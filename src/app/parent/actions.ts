"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { hashSecret } from "@/lib/auth";
import { db } from "@/lib/db";
import { familySession, type Family } from "@/lib/family";
import { PICTURES } from "@/lib/pictures";
import { setActingChild } from "@/lib/session";

export type ParentResult = { ok: true; next?: string } | { ok: false; error: string };

// Parent-only actions: a logged-in parent's phone, with no child using it right now.
async function parentFamily(): Promise<Family | null> {
  const f = await familySession();
  return f && !f.session.acting ? f : null;
}

// After setup, children who still need a picture + PIN are passed the phone one by one (P4–P6).
const handoverFor = (ids: string[]) => (ids.length ? `/parent/handover?kids=${ids.join(",")}` : "/parent");

/* ---------- P2 · Are these your children? + consent ---------- */

export async function confirmChildren(formData: FormData) {
  const f = await parentFamily();
  if (!f) redirect("/login");
  const mine = new Set(formData.getAll("mine").map(String));
  const picked = f.all.filter((c) => mine.has(c.id));
  if (!picked.length || formData.get("consent") !== "yes") redirect("/parent/setup");

  for (const c of f.all) {
    if (mine.has(c.id)) {
      await db.from("people").update({ parent_confirmed: true }).eq("id", c.id).eq("parent_id", f.session.owner.id);
    } else {
      // "Not mine": unlink from this phone. (A real school would also be told to fix its records.)
      await db.from("people").update({ parent_id: null, parent_confirmed: false }).eq("id", c.id).eq("parent_id", f.session.owner.id);
    }
  }
  await db.from("people").update({ consent_at: new Date().toISOString() }).eq("id", f.session.owner.id);

  redirect(f.hasPin ? handoverFor(picked.filter((c) => !c.ready).map((c) => c.id)) : "/parent/pin");
}

/* ---------- P3 · Set a parent PIN ---------- */

export async function setParentPin(pin: string): Promise<ParentResult> {
  const f = await parentFamily();
  if (!f) return { ok: false, error: "Log in first." };
  if (f.hasPin) return { ok: false, error: "A parent PIN is already set." };
  if (!/^\d{4}$/.test(pin)) return { ok: false, error: "Choose 4 numbers." };
  if (/^(\d)\1{3}$/.test(pin)) return { ok: false, error: "Pick 4 numbers that aren't all the same." };
  const { error } = await db.from("people").update({ pin_hash: await hashSecret(pin) }).eq("id", f.session.owner.id);
  if (error) return { ok: false, error: "Couldn't save. Please try again." };
  return { ok: true, next: handoverFor(f.children.filter((c) => !c.ready).map((c) => c.id)) };
}

/* ---------- P5 · A child picks a secret picture + PIN (first time, or a reset by the parent) ---------- */

const Secret = z.object({ picture: z.enum(PICTURES), pin: z.string().regex(/^\d{4}$/) });

export async function activateChild(childId: string, picture: string, pin: string): Promise<ParentResult> {
  const f = await parentFamily();
  if (!f) return { ok: false, error: "Hand the phone back to the parent to set this up." };
  const child = f.children.find((c) => c.id === childId);
  if (!child) return { ok: false, error: "That child isn't linked to this phone." };
  const input = Secret.safeParse({ picture, pin });
  if (!input.success) return { ok: false, error: "Pick a picture and 4 numbers." };

  const { error } = await db
    .from("people")
    .update({ secret_picture: input.data.picture, pin_hash: await hashSecret(input.data.pin), failed_tries: 0, locked_until: null })
    .eq("id", childId)
    .eq("parent_id", f.session.owner.id);
  if (error) return { ok: false, error: "Couldn't save. Please try again." };
  return { ok: true };
}

/* ---------- P8 · A child the school added: "Is Meera your child?" ---------- */

export async function addChild(formData: FormData) {
  const f = await parentFamily();
  if (!f) redirect("/login");
  const child = f.all.find((c) => c.id === formData.get("childId") && !c.confirmed);
  if (child) {
    await db.from("people").update({ parent_confirmed: true }).eq("id", child.id).eq("parent_id", f.session.owner.id);
    redirect(child.ready ? `/parent/children/${child.id}` : handoverFor([child.id]));
  }
  redirect("/parent/children");
}

export async function notMyChild(formData: FormData) {
  const f = await parentFamily();
  if (!f) redirect("/login");
  const child = f.all.find((c) => c.id === formData.get("childId") && !c.confirmed);
  if (child) {
    await db.from("people").update({ parent_id: null, parent_confirmed: false }).eq("id", child.id).eq("parent_id", f.session.owner.id);
  }
  redirect("/parent/children");
}

/* ---------- P6 · After the last child: the phone is in a child's hands ---------- */

// Once a child has held the phone, finishing logs that child in, so the parent's dashboard (and their
// brothers' and sisters' reports) still needs the parent PIN, the same as switching (P10).
export async function finishHandover(childId: string, go: "quiz" | "parent"): Promise<ParentResult> {
  const f = await parentFamily();
  if (!f) return { ok: false, error: "Log in first." };
  const child = f.children.find((c) => c.id === childId && c.ready);
  if (!child) return { ok: true, next: "/parent" };
  await setActingChild(f.session.id, child.id);
  return { ok: true, next: go === "quiz" ? "/student" : "/switch" };
}
