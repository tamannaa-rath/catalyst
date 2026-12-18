import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Flame } from "@/components/Flame";
import { ButtonLink, Screen } from "@/components/ui";
import { db, getToday } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { classLitToday, streakFor, todaysQuiz, weekFor } from "@/lib/student";

// S5 · Done! Streak kept
export default function DonePage() {
  return (
    <Screen>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Lighting your flame…</p>}>
        <Done />
      </Suspense>
    </Screen>
  );
}

async function Done() {
  const me = await requireRole("child");
  const today = await getToday();
  const classId = me.class_id ?? "";
  const quiz = await todaysQuiz(me.id, today);
  if (!quiz?.finished_at) redirect("/student");

  const [streak, week, lit, { data: cls }, { data: times }] = await Promise.all([
    streakFor(me.id, classId, today),
    weekFor(me.id, today),
    classLitToday(classId, today),
    db.from("classes").select("name").eq("id", classId).maybeSingle(),
    db.from("attempts").select("answered_at").eq("quiz_id", quiz.id).order("answered_at"),
  ]);

  const correct = quiz.questions.filter((q) => q.answered?.correct).length;
  const daysThisWeek = week.filter((d) => d.lit).length;
  // Time from the first answer to the last, as m:ss.
  const secs = times && times.length > 1
    ? Math.round((new Date(times[times.length - 1].answered_at).getTime() - new Date(times[0].answered_at).getTime()) / 1000)
    : 0;
  const time = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  const headline = correct === quiz.questions.length ? "Perfect score!" : streak >= 3 ? "You're on fire!" : "Streak kept!";

  return (
    <>
      <div className="flex flex-col items-center gap-1 pt-4 text-center">
        <div className="relative">
          <Flame size={120} />
          <span className="absolute inset-x-0 bottom-3 font-heading text-3xl font-extrabold text-white drop-shadow">{streak}</span>
        </div>
        <h1 className="text-[36px] leading-tight font-extrabold">{headline}</h1>
        <p className="font-bold text-muted">
          {streak}-day streak · Day {daysThisWeek} this week
          {daysThisWeek < 5 && ` · ${5 - daysThisWeek} more to join the regulars`}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat big={`${correct}/${quiz.questions.length}`} small="correct" />
        <Stat big={time} small="minutes" />
        <Stat big="+1" small={`flame for ${cls?.name ?? "your class"}`} />
      </div>

      <div className="flex flex-col gap-1 rounded-[22px] bg-mint-wash p-4 shadow-[0_4px_0_var(--color-mint-soft)]">
        <h2 className="text-xl font-extrabold">{lit.lit} of {lit.total} flames lit in {cls?.name}</h2>
        <p className="font-semibold">Keep every flame in your class lit together.</p>
      </div>

      <div className="mt-auto flex flex-col gap-3">
        <ButtonLink href="/student/class" tone="go">See {cls?.name ?? "your class"}&apos;s flames</ButtonLink>
        <ButtonLink href="/student/review" tone="plain">Review my answers</ButtonLink>
        <ButtonLink href="/student">Back home</ButtonLink>
      </div>
    </>
  );
}

function Stat({ big, small }: { big: string; small: string }) {
  return (
    <div className="flex flex-col items-center rounded-[20px] bg-white p-3 text-center shadow-[0_4px_0_var(--color-line)]">
      <span className="font-heading text-3xl font-extrabold">{big}</span>
      <span className="text-[13px] leading-tight font-bold text-muted">{small}</span>
    </div>
  );
}
