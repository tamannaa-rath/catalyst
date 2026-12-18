import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { TeacherBar } from "@/components/TeacherBar";
import { ButtonLink, Screen } from "@/components/ui";
import { requireRole } from "@/lib/session";
import { levelLabel, split } from "@/lib/quiz";
import { docTitles, lessonQuestions, lessonState, teacherLesson } from "@/lib/teacher";
import { ReviewQuestion } from "./ReviewQuestion";

// T7 · Review + edit questions
export default function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Screen>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Loading questions…</p>}>
        <Review params={params} />
      </Suspense>
    </Screen>
  );
}

async function Review({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireRole("teacher");
  const lesson = await teacherLesson((await params).id, me.id);
  if (!lesson) notFound();
  if (lessonState(lesson) !== "ready") redirect(`/teacher/lessons/${lesson.id}`); // still writing, or failed
  const [questions, titles] = await Promise.all([lessonQuestions(lesson.id), docTitles(lesson.document_ids)]);
  const sourceOf = (q: { source_doc_id: string | null; source_page: number | null }) =>
    q.source_doc_id && titles[q.source_doc_id] ? `From ${titles[q.source_doc_id]} · p.${q.source_page}` : "From your topic line";
  const { revision } = split(lesson.question_count);

  return (
    <>
      <TeacherBar name={me.name} back={{ href: `/teacher/lessons/${lesson.id}`, label: "Quiz" }} />
      <div>
        <h1 className="text-[32px] leading-tight font-extrabold">Review questions</h1>
        <p className="font-bold text-muted">
          Grade {lesson.classes.grade} · {lesson.question_count} questions · {levelLabel(lesson.difficulty)}
        </p>
      </div>

      {questions.map((q, i) => (
        <ReviewQuestion key={q.id} lessonId={lesson.id} number={i + 1} question={q} source={sourceOf(q)} />
      ))}

      <p className="rounded-2xl bg-brand-soft p-4 text-sm font-semibold">
        Plus {revision} revision questions for each student, picked from what they got wrong before.
        You&apos;ll see those in tomorrow&apos;s summary.
      </p>

      <ButtonLink href={`/teacher/lessons/${lesson.id}`}>Looks good</ButtonLink>
    </>
  );
}
