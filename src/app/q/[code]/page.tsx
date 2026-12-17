import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Flame } from "@/components/Flame";
import { ButtonLink, Card, Screen } from "@/components/ui";
import { db } from "@/lib/db";
import { getMe } from "@/lib/demo";
import { familyOf } from "@/lib/student";
import { pickChild } from "@/app/student/actions";

// S1 · Opened from WhatsApp: who's taking today's quiz?
export default function QuizLinkPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Screen>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Opening the quiz…</p>}>
        <Who params={params} />
      </Suspense>
    </Screen>
  );
}

async function Who({ params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toUpperCase();
  const { data: lesson } = /^G\d{1,2}-[A-Z0-9]{4}$/.test(code)
    ? await db.from("lessons").select("id, classes:class_id (grade)").eq("share_code", code).maybeSingle<{ id: string; classes: { grade: number } }>()
    : { data: null };

  if (!lesson) {
    return (
      <Message title="This link doesn't work" body="Check you have the whole link from the class WhatsApp group, or ask your teacher to share it again." />
    );
  }

  // Phase 4 replaces this with the phone's real login. For now the demo picker says whose phone it is.
  const me = await getMe();
  if (!me) redirect(`/demo?next=/q/${code}`);
  if (me.role === "teacher") {
    return <Message title="This link is for children" body="Children open it to take the quiz. You can see how it went in tomorrow's summary." />;
  }

  const family = await familyOf(me);

  return (
    <>
      <div className="flex items-center justify-between">
        <span className="font-heading text-2xl font-extrabold text-brand">Catalyst</span>
        <span className="rounded-full bg-mint-wash px-3 py-1 text-[12px] font-extrabold text-go-dark">Opened from WhatsApp</span>
      </div>

      <div>
        <h1 className="text-[32px] leading-tight font-extrabold">Who&apos;s taking today&apos;s quiz?</h1>
        <p className="font-semibold text-muted">Tap your name.</p>
      </div>

      <div className="flex flex-col gap-3">
        {family.map((c) => (
          <form key={c.id} action={pickChild}>
            <input type="hidden" name="childId" value={c.id} />
            <button
              type="submit"
              className="flex min-h-18 w-full items-center gap-4 rounded-[22px] bg-white px-4 text-left shadow-[0_4px_0_var(--color-line)] active:translate-y-1 active:shadow-none"
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-soft font-heading text-2xl font-extrabold">
                {c.name.charAt(0)}
              </span>
              <span className="flex flex-col">
                <span className="font-heading text-2xl leading-tight font-extrabold">{c.name}</span>
                <span className="text-sm font-bold text-muted">Grade {c.grade} · {c.className}</span>
              </span>
            </button>
          </form>
        ))}
        {family.length === 0 && (
          <p className="rounded-2xl bg-marigold-wash p-4 font-semibold">No children are set up on this phone yet. Ask your parent to set you up.</p>
        )}
      </div>

      <ButtonLink href="/parent" tone="plain" className="mt-auto">I&apos;m the parent</ButtonLink>
    </>
  );
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <Card className="mt-10 items-center text-center">
      <Flame size={56} lit={false} />
      <h1 className="text-2xl font-extrabold">{title}</h1>
      <p className="font-semibold text-muted">{body}</p>
    </Card>
  );
}
