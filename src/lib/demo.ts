import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";

// TEMPORARY stand-in for logging in (Phase 1–3). The "choose who you are" screen stores a person's id
// in this cookie. Phase 4 replaces this file with real sessions; pages only use getMe / requireRole.
const COOKIE = "catalyst_demo_as";

export type Role = "teacher" | "parent" | "child";
export type Person = { id: string; role: Role; name: string; class_id: string | null; parent_id: string | null };

export async function getMe(): Promise<Person | null> {
  const id = (await cookies()).get(COOKIE)?.value;
  if (!id) return null;
  const { data } = await db.from("people").select("id, role, name, class_id, parent_id").eq("id", id).maybeSingle();
  return (data as Person | null) ?? null;
}

// Sends anyone who isn't the right role back to the picker.
export async function requireRole(role: Role): Promise<Person> {
  const me = await getMe();
  if (!me || me.role !== role) redirect("/demo");
  return me;
}

export async function actAs(personId: string) {
  (await cookies()).set(COOKIE, personId, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
}

export async function stopActing() {
  (await cookies()).delete(COOKIE);
}
