import Link from "next/link";
import { initials } from "@/lib/teacher";

// Top bar on every teacher screen: back link or brand on the left, the teacher's initials on the right.
export function TeacherBar({ name, back }: { name: string; back?: { href: string; label: string } }) {
  return (
    <div className="flex items-center justify-between">
      {back ? (
        <Link href={back.href} className="flex min-h-11 items-center gap-1 font-extrabold text-brand no-underline">
          <span aria-hidden="true">‹</span> {back.label}
        </Link>
      ) : (
        <span className="font-heading text-2xl font-extrabold text-brand">Catalyst</span>
      )}
      <Link
        href="/demo"
        title={`${name} · switch person`}
        className="flex size-11 items-center justify-center rounded-full bg-brand font-heading text-base font-extrabold text-white no-underline"
      >
        {initials(name)}
      </Link>
    </div>
  );
}
