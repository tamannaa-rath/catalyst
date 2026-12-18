import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Flame } from "@/components/Flame";
import { TeacherBar } from "@/components/TeacherBar";
import { ButtonLink, Card, Screen } from "@/components/ui";
import { requireRole } from "@/lib/session";
import { QUIZ_CLOSES, QUIZ_OPENS, levelLabel, split } from "@/lib/quiz";
import { docTitles, lessonQuestions, lessonState, teacherLesson } from "@/lib/teacher";
import { ShareLink } from "./ShareLink";
import { Writing, WritingFailed } from "./Writing";

// T6 · Quiz ready! + WhatsApp link
export default function QuizReadyPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Screen>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Loading…</p>}>
        <QuizReady params={params} />
      </Suspense>
    </Screen>
  );
}

async function QuizReady({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireRole("teacher");
  const lesson = await teacherLesson((await params).id, me.id);
  if (!lesson) notFound();

  const state = lessonState(lesson);
  if (state !== "ready") {
    return (
      <>
        <TeacherBar name={me.name} back={{ href: "/teacher", label: "New lesson" }} />
        {state === "writing" ? (
          <Writing count={split(lesson.question_count).today} topic={lesson.topic} />
        ) : (
          <WritingFailed lessonId={lesson.id} topic={lesson.topic} />
        )}
      </>
    );
  }

  // The link has to work from a phone, so build it from the address the teacher is using.
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const link = `${origin}/q/${lesson.share_code}`;

  const [questions, titles] = await Promise.all([lessonQuestions(lesson.id), docTitles(lesson.document_ids)]);
  const chapters = Object.values(titles);
  const checked = questions.length > 0 && questions.every((q) => q.checked);
  const fixed = questions.filter((q) => q.verifier_note && !q.edited).length;

  const grade = `Grade ${lesson.classes.grade}`;
  const n = lesson.question_count;
  const { today, revision } = split(n);
  const message =
    `Today's Catalyst quiz for ${grade} is ready! ${n} questions, about ${n} minutes. ` +
    `Open: ${link} (open till ${QUIZ_CLOSES})`;

  return (
    <>
      <TeacherBar name={me.name} back={{ href: "/teacher", label: "New lesson" }} />

      <div className="flex flex-col items-center gap-1 text-center">
        <Flame size={64} />
        <h1 className="text-[34px] leading-tight font-extrabold">Quiz ready!</h1>
        <p className="font-bold text-muted">
          {grade} · {lesson.classes.name} · {n} questions · {levelLabel(lesson.difficulty)}
        </p>
        <span className="mt-1 rounded-full bg-marigold-soft px-3 py-1 text-[13px] font-extrabold">
          Opens for children at {QUIZ_OPENS}
        </span>
      </div>

      <Card>
        <h2 className="text-xl font-extrabold">Share with {grade}</h2>
        <p className="text-sm font-semibold text-muted">
          This quiz has its own link. Post it in the class WhatsApp group.
        </p>
        <ShareLink link={link} message={message} />
        <p className="text-[13px] font-semibold text-muted">
          Children open the link and tap their name, secret picture and PIN. The link closes at {QUIZ_CLOSES}.
        </p>
      </Card>

      <Card>
        <h2 className="text-xl font-extrabold">What&apos;s in it</h2>
        <p className="font-semibold">
          {today} on today&apos;s topic and {revision} revision questions picked for each student.
        </p>
        <p className="rounded-2xl bg-bg p-3 text-sm font-semibold text-muted">
          <span className="font-extrabold text-ink">Topic:</span> {lesson.topic}
          {chapters.length > 0 && (
            <>
              <br />
              <span className="font-extrabold text-ink">From:</span> {chapters.join(", ")}
            </>
          )}
        </p>
        <p className={`text-sm font-bold ${checked ? "text-go-dark" : "text-muted"}`}>
          {checked
            ? `✓ Every question checked by Catalyst${fixed ? ` · ${fixed} reworded` : ""}`
            : "Catalyst couldn't double-check these just now. Please glance over them."}
        </p>
        <ButtonLink href={`/teacher/lessons/${lesson.id}/review`} tone="plain">
          Review questions
        </ButtonLink>
      </Card>
    </>
  );
}
