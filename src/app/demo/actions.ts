"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { actAs } from "@/lib/demo";

const HOME = { teacher: "/teacher", parent: "/parent", child: "/student" } as const;

export async function chooseWho(formData: FormData) {
  const id = z.uuid().safeParse(formData.get("personId"));
  if (!id.success) redirect("/demo");

  const { data: person } = await db.from("people").select("id, role").eq("id", id.data).maybeSingle();
  if (!person) redirect("/demo");

  await actAs(person.id);
  redirect(HOME[person.role as keyof typeof HOME]);
}
