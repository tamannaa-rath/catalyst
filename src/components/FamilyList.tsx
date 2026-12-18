import Link from "next/link";
import type { FamilyChild } from "@/lib/family";

// The children on this family phone. Tapping a name goes to their picture + PIN login (S2).
export function FamilyList({ kids, current }: { kids: FamilyChild[]; current?: string | null }) {
  if (!kids.length) {
    return <p className="rounded-2xl bg-marigold-wash p-4 font-semibold">No children are linked to this phone yet. Ask your school to add them.</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      {kids.map((c) => (
        <Link key={c.id} href={c.id === current ? "/student" : `/student/login/${c.id}`}
          className="flex min-h-18 w-full items-center gap-4 rounded-[22px] bg-white px-4 text-ink no-underline shadow-[0_4px_0_var(--color-line)] active:translate-y-1 active:shadow-none">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-soft font-heading text-2xl font-extrabold">{c.name.charAt(0)}</span>
          <span className="flex flex-col">
            <span className="font-heading text-2xl leading-tight font-extrabold">{c.name}</span>
            <span className="text-sm font-bold text-muted">Grade {c.grade} · {c.className}{c.id === current ? " · using the phone now" : ""}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
