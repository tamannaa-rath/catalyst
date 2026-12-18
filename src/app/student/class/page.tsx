import Link from "next/link";
import { Suspense } from "react";
import { Flame } from "@/components/Flame";
import { Card, Screen } from "@/components/ui";
import { db, getToday } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { classLitToday, regularsThisWeek, todaysQuiz, weekFor } from "@/lib/student";

const TINTS = ["bg-mint-soft", "bg-marigold-soft", "bg-brand-soft", "bg-oops-bg"];

// S6 · Class flames (no ranks)
export default function ClassFlamesPage() {
  return (
    <Screen>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Loading…</p>}>
        <ClassFlames />
      </Suspense>
    </Screen>
  );
}

async function ClassFlames() {
  const me = await requireRole("child");
  const today = await getToday();
  const classId = me.class_id ?? "";

  const [{ data: cls }, lit, week, regulars, quiz] = await Promise.all([
    db.from("classes").select("name").eq("id", classId).maybeSingle(),
    classLitToday(classId, today),
    weekFor(me.id, today),
    regularsThisWeek(classId, today),
    todaysQuiz(me.id, today),
  ]);

  const doneToday = !!quiz?.finished_at;
  const myDays = week.filter((d) => d.lit).length;
  const imRegular = regulars.includes(me.name);
  const toGo = lit.total - lit.lit;
  // Your own lamp comes first, then the others lit, then unlit. No names on lamps.
  const others = lit.lit - (doneToday ? 1 : 0);
  const lamps = [
    { you: true, lit: doneToday },
    ...Array.from({ length: Math.max(lit.total - 1, 0) }, (_, i) => ({ you: false, lit: i < others })),
  ];

  return (
    <>
      <div className="flex items-center justify-between">
        <Link href="/student" className="flex min-h-11 items-center gap-1 font-extrabold text-brand no-underline">
          <span aria-hidden="true">‹</span> Home
        </Link>
      </div>
      <h1 className="text-[32px] leading-tight font-extrabold">{cls?.name}&apos;s flames</h1>

      <Card>
        <div className="grid grid-cols-8 gap-1.5" aria-label={`${lit.lit} of ${lit.total} flames lit today`}>
          {lamps.map((l, i) => (
            <span
              key={i}
              className={`flex aspect-square items-center justify-center rounded-xl ${l.lit ? "bg-marigold-wash" : "bg-bg"} ${l.you ? "ring-3 ring-brand" : ""}`}
              title={l.you ? "You" : undefined}
            >
              <Flame size={22} lit={l.lit} />
            </span>
          ))}
        </div>
        <p className="text-lg font-extrabold">
          {lit.lit} of {lit.total} lit.{" "}
          {toGo > 0 ? `${toGo} to go before tonight!` : "Every flame is lit today!"}
        </p>
      </Card>

      <div className="flex items-center gap-3 rounded-[22px] bg-brand p-4 text-white shadow-[0_5px_0_var(--color-brand-dark)]">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white font-heading text-xl font-extrabold text-brand">
          {me.name.charAt(0)}
        </span>
        <div>
          <p className="font-extrabold">You · {myDays} of 5 days</p>
          <p className="text-sm font-semibold text-brand-soft">
            {imRegular ? "You're a regular this week!" : doneToday ? "Practise tomorrow to keep going." : "Practise today to keep your flame lit."}
          </p>
        </div>
      </div>

      <Card>
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-extrabold">This week&apos;s regulars</h2>
          <span className="text-sm font-extrabold text-muted">A to Z</span>
        </div>
        {regulars.length ? (
          <ul className="flex flex-col gap-2">
            {regulars.map((name, i) => (
              <li key={name} className="flex items-center gap-3">
                <span className={`flex size-9 items-center justify-center rounded-full font-heading font-extrabold ${TINTS[i % TINTS.length]}`}>
                  {name.charAt(0)}
                </span>
                <span className="font-extrabold">{name}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-semibold text-muted">Nobody yet. Practise every day this week to be the first!</p>
        )}
        <p className="text-[13px] font-bold text-muted">No scores or ranks here. Just who showed up.</p>
      </Card>
    </>
  );
}
