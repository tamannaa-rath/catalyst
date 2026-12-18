import "server-only";
import { db } from "@/lib/db";
import { getSession, type Session } from "@/lib/session";

export type FamilyChild = { id: string; name: string; grade: number; className: string; ready: boolean };

// A family phone is a parent's logged-in session. Returns it (with the parent's children), or null.
export async function familySession(): Promise<{ session: Session; children: FamilyChild[] } | null> {
  const session = await getSession();
  if (!session || session.stage !== "ready" || session.owner.role !== "parent") return null;
  const { data } = await db
    .from("people")
    .select("id, name, pin_hash, classes:class_id (name, grade)")
    .eq("role", "child")
    .eq("parent_id", session.owner.id)
    .order("name")
    .returns<{ id: string; name: string; pin_hash: string | null; classes: { name: string; grade: number } | null }[]>();
  const children = (data ?? [])
    .map((c) => ({ id: c.id, name: c.name, grade: c.classes?.grade ?? 0, className: c.classes?.name ?? "", ready: !!c.pin_hash }))
    .sort((a, b) => b.grade - a.grade);
  return { session, children };
}
