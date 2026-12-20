import Link from "next/link";
import { Suspense } from "react";
import { Flame } from "@/components/Flame";
import { Button, ButtonLink, Card, Screen } from "@/components/ui";
import { db, getToday } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { split } from "@/lib/quiz";
import { pickRevision } from "@/lib/revision";
import { classLitToday, streakFor, todayLesson, todaysQuiz, weekFor } from "@/lib/student";
import { startQuiz } from "./actions";
import { SaveForOffline } from "./SaveForOffline";

// S3 · Student home
export default function StudentHome() {
  return (
    <Screen>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Loading…</p>}>
        <Home />
      </Suspense>
    </Screen>
  );
}

async function Home() {
  const me = await requireRole("child");
  const today = await getToday();
  const classId = me.class_id ?? "";

  const [{ data: cls }, lesson, quiz, streak, week, lit] = await Promise.all([
    db.from("classes").select("name").eq("id", classId).maybeSingle(),
    todayLesson(classId, today),
    todaysQuiz(me.id, today),
    streakFor(me.id, classId, today),
    weekFor(me.id, today),
    classLitToday(classId, today),
  ]);

  const answered = quiz?.questions.filter((q) => q.answered).length ?? 0;
  const total = quiz?.questions.length ?? 0;
  const finished = !!quiz?.finished_at;
  const topic = lesson?.topic.split(/[:.]/)[0].trim();

  // "3 new + 2 revision": from the quiz once it's made, or a preview of what Start will pick.
  let fresh = 0, revision = 0, catchup = 0;
  if (quiz) {
    fresh = quiz.questions.filter((q) => q.kind === "today").length;
    revision = quiz.questions.filter((q) => q.kind === "revision").length;
    catchup = quiz.questions.filter((q) => q.kind === "catchup").length;
  } else if (lesson) {
    const parts = split(lesson.question_count);
    fresh = parts.today;
    ({ revision, catchup } = await pickRevision(me.id, classId, today, parts.revision));
  }

  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-extrabold text-muted">Class {cls?.name}</p>
          <h1 className="text-[32px] leading-tight font-extrabold">Hi, {me.name}!</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 shadow-[0_3px_0_var(--color-line)]" title={`${streak}-day streak`}>
            <Flame size={22} lit={streak > 0} />
            <span className="font-heading text-xl font-extrabold">{streak}</span>
          </span>
          <Link href="/switch" title="Switch person" className="flex size-11 items-center justify-center rounded-full bg-brand font-heading text-lg font-extrabold text-white no-underline">
            {me.name.charAt(0)}
          </Link>
        </div>
      </div>

      {/* Today's quiz */}
      <div className="flex flex-col gap-3 rounded-[26px] bg-brand p-5 text-white shadow-[0_6px_0_var(--color-brand-dark)]">
        <span className="text-[13px] font-extrabold tracking-wide text-brand-light">TODAY&apos;S QUIZ</span>
        {!lesson ? (
          <>
            <h2 className="text-2xl leading-tight font-extrabold">No quiz yet today</h2>
            <p className="font-semibold text-brand-soft">Your teacher posts it after class. Check back this evening!</p>
          </>
        ) : (
          <>
            <h2 className="text-[28px] leading-tight font-extrabold">{topic}</h2>
            <p className="font-semibold text-brand-soft">
              {fresh} new{revision ? ` + ${revision} revision` : ""}{catchup ? ` + ${catchup} catch-up` : ""} · about {Math.max(2, fresh + revision + catchup)} min
            </p>
            {finished ? (
              <ButtonLink href="/student/done" tone="go">Done! Streak kept ✓</ButtonLink>
            ) : quiz && answered > 0 ? (
              <ButtonLink href="/student/quiz" tone="marigold">Continue · {answered} of {total} done</ButtonLink>
            ) : (
              <form action={startQuiz}>
                <Button type="submit" tone="marigold">Start</Button>
              </form>
            )}
          </>
        )}
      </div>

      {lesson && !finished && <SaveForOffline />}

      {/* This week */}
      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold">Your streak this week</h2>
          <span className="font-extrabold text-muted">{week.filter((d) => d.lit).length} of 5</span>
        </div>
        <div className="flex justify-between">
          {week.map((d) => (
            <div key={d.date} className="flex flex-col items-center gap-1">
              <span className={`flex size-12 items-center justify-center rounded-full ${d.lit ? "bg-marigold-wash" : "bg-bg"} ${d.isToday ? "ring-3 ring-brand-light" : ""}`}>
                <Flame size={28} lit={d.lit} />
              </span>
              <span className={`text-[13px] font-extrabold ${d.isToday ? "text-brand" : "text-muted"}`}>{d.label}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Class goal: everyone's flame lit together, no ranks */}
      <Link href="/student/class" className="flex flex-col gap-3 rounded-[22px] bg-mint-wash p-4 text-ink no-underline shadow-[0_4px_0_var(--color-mint-soft)] active:translate-y-1 active:shadow-none">
        <h2 className="flex justify-between text-xl font-extrabold">Light up {cls?.name} <span aria-hidden="true" className="text-go-dark">›</span></h2>
        <div className="h-3 overflow-hidden rounded-full bg-white">
          <div className="h-full rounded-full bg-go" style={{ width: `${lit.total ? Math.round((lit.lit / lit.total) * 100) : 0}%` }} />
        </div>
        <p className="font-bold">{lit.lit} of {lit.total} flames lit today</p>
      </Link>
    </>
  );
}
