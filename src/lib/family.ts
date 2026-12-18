import "server-only";
import { db } from "@/lib/db";
import { getSession, type Session } from "@/lib/session";

export type FamilyChild = {
  id: string;
  name: string;
  grade: number;
  className: string;
  confirmed: boolean; // the parent said "My child"
  ready: boolean; // has a secret picture + PIN
};

export type Family = {
  session: Session;
  children: FamilyChild[]; // confirmed children: the ones who can use this phone
  all: FamilyChild[]; // also children the school added that the parent hasn't confirmed yet (NEW)
  consented: boolean;
  hasPin: boolean;
};

// A family phone is a parent's logged-in session. Returns it with the parent's children, or null.
export async function familySession(): Promise<Family | null> {
  const session = await getSession();
  if (!session || session.stage !== "ready" || session.owner.role !== "parent") return null;

  const [{ data: kids }, { data: parent }] = await Promise.all([
    db
      .from("people")
      .select("id, name, pin_hash, parent_confirmed, classes:class_id (name, grade)")
      .eq("role", "child")
      .eq("parent_id", session.owner.id)
      .order("name")
      .returns<{ id: string; name: string; pin_hash: string | null; parent_confirmed: boolean; classes: { name: string; grade: number } | null }[]>(),
    db.from("people").select("consent_at, pin_hash").eq("id", session.owner.id).single(),
  ]);

  const all = (kids ?? [])
    .map((c) => ({
      id: c.id,
      name: c.name,
      grade: c.classes?.grade ?? 0,
      className: c.classes?.name ?? "",
      confirmed: c.parent_confirmed,
      ready: !!c.pin_hash,
    }))
    .sort((a, b) => b.grade - a.grade);

  return {
    session,
    all,
    children: all.filter((c) => c.confirmed),
    consented: !!parent?.consent_at,
    hasPin: !!parent?.pin_hash,
  };
}

// Where a parent who hasn't finished first-time setup must go next (or null if they're done).
export function setupStep(f: Family): string | null {
  if (!f.consented) return "/parent/setup"; // P2 · confirm children + consent
  if (!f.hasPin) return "/parent/pin"; // P3 · set a parent PIN
  return null;
}
