"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { refresh } from "next/cache";
import { db, getToday } from "@/lib/db";
import { nextSchoolDay } from "@/lib/days";
import { actAs } from "@/lib/demo";

const HOME = { teacher: "/teacher", parent: "/parent", child: "/student" } as const;

export async function chooseWho(formData: FormData) {
  const id = z.uuid().safeParse(formData.get("personId"));
  if (!id.success) redirect("/demo");

  const { data: person } = await db.from("people").select("id, role").eq("id", id.data).maybeSingle();
  if (!person) redirect("/demo");

  await actAs(person.id);
  // Came from a quiz link? Go back to it (only to our own /q/ links, never anywhere else).
  const next = String(formData.get("next") ?? "");
  if (person.role !== "teacher" && /^\/q\/G\d{1,2}-[A-Z0-9]{4}$/.test(next)) redirect(next);
  redirect(HOME[person.role as keyof typeof HOME]);
}

/* ---------- Demo clock: jump to the next school day ---------- */

export async function nextDay() {
  const next = nextSchoolDay(await getToday());
  const { error } = await db.from("settings").update({ value: next }).eq("key", "demo_today");
  if (error) throw new Error(`Could not move the demo clock: ${error.message}`);
  refresh();
}
