import Link from "next/link";
import { Suspense } from "react";
import { Screen } from "@/components/ui";
import { TeacherBar } from "@/components/TeacherBar";
import { getToday } from "@/lib/db";
import { addDays, shortDate } from "@/lib/days";
import { requireRole } from "@/lib/session";
import { dayStats, lastLessonDay } from "@/lib/insights";
import { teacherClasses, type ClassRow } from "@/lib/teacher";
import { classDocuments } from "@/lib/documents";
import { LessonForm, type Chapter } from "./LessonForm";

// T4 · Pick class + log today's lesson, with yesterday's results underneath
export default function TeacherHome({ searchParams }: { searchParams: Promise<{ class?: string }> }) {
  return (
    <Screen>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Loading your classes…</p>}>
        <LogLesson searchParams={searchParams} />
      </Suspense>
    </Screen>
  );
}

async function LogLesson({ searchParams }: { searchParams: Promise<{ class?: string }> }) {
  const me = await requireRole("teacher");
  const classes = await teacherClasses(me.id);
  const wanted = (await searchParams).class;
  const startClass = classes.find((c) => c.id === wanted)?.id;
  // Ready chapters per class, for "Use the textbook" (T5).
  const chapters: Record<string, Chapter[]> = {};
  for (const d of await classDocuments(classes.map((c) => c.id))) {
    if (d.status === "ready") (chapters[d.class_id] ??= []).push({ id: d.id, title: d.title, pages: d.page_count });
  }

  return (
    <>
      <TeacherBar name={me.name} />
      <h1 className="text-[32px] leading-tight font-extrabold">What did you teach today?</h1>
      {classes.length === 0 ? (
        <p className="rounded-2xl bg-marigold-wash p-4 font-semibold">
          You don&apos;t have any classes yet. Classes are set up by your school admin.
        </p>
      ) : (
        <>
          {/* The key makes the form start fresh when a summary sends the teacher here for a class:
              Next.js keeps a page's old state when you come back to it, which would keep the old choice. */}
          <LessonForm key={startClass ?? "none"} classes={classes} startClass={startClass} chapters={chapters} />
          <Suspense fallback={null}>
            <YesterdaysResults classes={classes} />
          </Suspense>
        </>
      )}
    </>
  );
}

// "Yesterday's results": one card per class that had a lesson, tap for the full summary (T8).
async function YesterdaysResults({ classes }: { classes: ClassRow[] }) {
  const today = await getToday();
  const cards = (
    await Promise.all(
      classes.map(async (c) => {
        const day = await lastLessonDay(c.id, today);
        if (!day) return null;
        const { lit, size } = await dayStats(c.id, day);
        return { ...c, day, lit, size };
      }),
    )
  ).filter((c) => c !== null);
  if (!cards.length) return null;

  return (
    <section className="flex flex-col gap-3 pt-2">
      <div>
        <h2 className="text-xl font-extrabold">Yesterday&apos;s results</h2>
        <p className="text-sm font-semibold text-muted">Tap a class to see its summary.</p>
      </div>
      {cards.map((c) => (
        <Link
          key={c.id}
          href={`/teacher/summary/${c.id}`}
          className="flex items-center gap-3 rounded-[22px] bg-white p-4 text-ink no-underline shadow-[0_4px_0_var(--color-line)] active:translate-y-1 active:shadow-none"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft font-heading text-xl font-extrabold">
            {c.grade}
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="font-extrabold">
              {c.name} <span className="text-sm font-bold text-muted">· {c.day === addDays(today, -1) ? "yesterday" : shortDate(c.day)}</span>
            </span>
            <span className="h-2 overflow-hidden rounded-full bg-bg">
              <span className="block h-full rounded-full bg-go" style={{ width: `${c.size ? Math.round((c.lit / c.size) * 100) : 0}%` }} />
            </span>
            <span className="text-[13px] font-bold text-muted">{c.lit} of {c.size} flames lit</span>
          </span>
          <span aria-hidden="true" className="text-2xl font-extrabold text-brand">›</span>
        </Link>
      ))}
    </section>
  );
}
