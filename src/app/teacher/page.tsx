import { Suspense } from "react";
import { Screen } from "@/components/ui";
import { TeacherBar } from "@/components/TeacherBar";
import { requireRole } from "@/lib/demo";
import { teacherClasses } from "@/lib/teacher";
import { LessonForm } from "./LessonForm";

// T4 · Pick class + log today's lesson
export default function TeacherHome() {
  return (
    <Screen>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Loading your classes…</p>}>
        <LogLesson />
      </Suspense>
    </Screen>
  );
}

async function LogLesson() {
  const me = await requireRole("teacher");
  const classes = await teacherClasses(me.id);

  return (
    <>
      <TeacherBar name={me.name} />
      <h1 className="text-[32px] leading-tight font-extrabold">What did you teach today?</h1>
      {classes.length === 0 ? (
        <p className="rounded-2xl bg-marigold-wash p-4 font-semibold">
          You don&apos;t have any classes yet. Classes are set up by your school admin.
        </p>
      ) : (
        <LessonForm classes={classes} />
      )}
    </>
  );
}
