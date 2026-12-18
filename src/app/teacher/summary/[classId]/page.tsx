import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Flame } from "@/components/Flame";
import { TeacherBar } from "@/components/TeacherBar";
import { ButtonLink, Card, Screen } from "@/components/ui";
import { getToday } from "@/lib/db";
import { addDays, shortDate } from "@/lib/days";
import { requireRole } from "@/lib/session";
import { classInsight, lastLessonDay, notPractised } from "@/lib/insights";
import { teacherClasses } from "@/lib/teacher";

// T8 · Next morning: grade summary
export default function SummaryPage({ params }: { params: Promise<{ classId: string }> }) {
  return (
    <Screen>
      <Suspense fallback={<SummaryLoading />}>
        <Summary params={params} />
      </Suspense>
    </Screen>
  );
}

function SummaryLoading() {
  return (
    <div className="flex flex-col items-center gap-2 pt-16 text-center">
      <Flame size={48} className="animate-pulse" />
      <p className="font-bold text-muted">Reading yesterday&apos;s answers…</p>
    </div>
  );
}

async function Summary({ params }: { params: Promise<{ classId: string }> }) {
  const me = await requireRole("teacher");
  const { classId } = await params;
  const cls = (await teacherClasses(me.id)).find((c) => c.id === classId);
  if (!cls) notFound(); // only the class's own teacher sees this

  const today = await getToday();
  const day = await lastLessonDay(cls.id, today);

  if (!day) {
    return (
      <>
        <TeacherBar name={me.name} back={{ href: "/teacher", label: "Home" }} />
        <Card className="mt-6 items-center text-center">
          <Flame size={56} lit={false} />
          <h1 className="text-2xl font-extrabold">No results yet for {cls.name}</h1>
          <p className="font-semibold text-muted">After children take a quiz, their results show here the next morning.</p>
          <ButtonLink href={`/teacher?class=${cls.id}`}>Log today&apos;s lesson</ButtonLink>
        </Card>
      </>
    );
  }

  const [insight, quiet] = await Promise.all([classInsight(cls.id, cls.grade, day), notPractised(cls.id, day)]);
  const when = day === addDays(today, -1) ? "Yesterday" : shortDate(day);
  const avg = insight.avgSeconds == null ? "—" : `${Math.floor(insight.avgSeconds / 60)}m ${String(insight.avgSeconds % 60).padStart(2, "0")}s`;

  return (
    <>
      <TeacherBar name={me.name} back={{ href: "/teacher", label: "Home" }} />
      <div>
        <p className="font-extrabold text-muted">Good morning!</p>
        <h1 className="text-[32px] leading-tight font-extrabold">{when} in {cls.name}</h1>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col rounded-[22px] bg-white p-4 shadow-[0_4px_0_var(--color-line)]">
          <span className="font-heading text-[28px] leading-none font-extrabold text-brand">{insight.lit} / {insight.size}</span>
          <span className="text-sm font-bold text-muted">flames lit</span>
        </div>
        <div className="flex flex-col rounded-[22px] bg-white p-4 shadow-[0_4px_0_var(--color-line)]">
          <span className="font-heading text-[28px] leading-none font-extrabold text-brand">{avg}</span>
          <span className="text-sm font-bold text-muted">average time</span>
        </div>
      </div>

      {insight.missed ? (
        <div className="flex flex-col gap-2 rounded-[22px] bg-marigold-wash p-4 shadow-[0_4px_0_var(--color-marigold-soft)]">
          <span className="text-[12px] font-extrabold tracking-wide text-[#6E4A00]">RETEACH IN 2 MINUTES</span>
          <p className="text-lg leading-snug font-extrabold">
            {insight.reteach ?? `${Math.round(insight.missed.wrongRate * 100)}% got Q${insight.missed.number} wrong${insight.missed.commonWrong ? `, most picked “${insight.missed.commonWrong}”` : ""}.`}
          </p>
          {insight.opener && <p className="font-semibold">Try opening with: “{insight.opener}”</p>}
          <p className="rounded-xl bg-white/70 p-3 text-sm font-semibold text-muted">
            Q{insight.missed.number}: {insight.missed.stem} <span className="font-extrabold text-go-dark">Answer: {insight.missed.right}</span>
          </p>
        </div>
      ) : insight.lit > 0 ? (
        <div className="rounded-[22px] bg-mint-wash p-4 font-extrabold">Everyone who answered got every question right. Nothing to reteach!</div>
      ) : (
        <div className="rounded-[22px] bg-bg p-4 font-bold text-muted">Nobody took the quiz, so there&apos;s nothing to reteach.</div>
      )}

      {quiet.length > 0 && (
        <Card>
          <span className="text-[12px] font-extrabold tracking-wide text-muted">NO PRACTICE FOR 3 DAYS · ONLY YOU SEE THIS</span>
          {quiet.map((k) => (
            <div key={k.id} className="flex min-h-12 items-center justify-between gap-3">
              <span className="font-extrabold">{k.name}</span>
              {k.parentPhone ? (
                <a
                  href={`https://wa.me/${k.parentPhone.replace(/\D/g, "")}?text=${encodeURIComponent(
                    `Namaste! This is ${me.name}, ${k.name}'s class teacher (${cls.name}). ${k.name} hasn't done the 5-minute Catalyst quiz for a few days. Could you remind them this evening? Thank you!`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center rounded-xl bg-bg px-4 font-extrabold text-brand no-underline"
                >
                  Nudge
                </a>
              ) : (
                <span className="text-[13px] font-bold text-muted">No parent number</span>
              )}
            </div>
          ))}
        </Card>
      )}

      <ButtonLink href={`/teacher?class=${cls.id}`} className="mt-auto">Log today&apos;s lesson</ButtonLink>
    </>
  );
}
