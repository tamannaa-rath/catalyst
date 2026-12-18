import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Flame } from "@/components/Flame";
import { ButtonLink, Card, Screen } from "@/components/ui";
import { db } from "@/lib/db";
import { FamilyList } from "@/components/FamilyList";
import { familySession, setupStep } from "@/lib/family";
import { getMe } from "@/lib/session";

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
    ? await db.from("lessons").select("id, classes:class_id (grade)").eq("share_code", code).eq("status", "ready").maybeSingle<{ id: string; classes: { grade: number } }>()
    : { data: null };

  if (!lesson) {
    return (
      <Message title="This link doesn't work" body="Check you have the whole link from the class WhatsApp group, or ask your teacher to share it again." />
    );
  }

  // The link opens on a phone: a family phone (parent logged in) shows that family's children.
  const me = await getMe();
  if (!me) redirect(`/login?next=/q/${code}`);
  if (me.role === "teacher") {
    return <Message title="This link is for children" body="Children open it to take the quiz. You can see how it went in tomorrow's summary." />;
  }
  const family = await familySession();
  if (!family) redirect(`/login?next=/q/${code}`);
  const step = !family.session.acting && setupStep(family);
  if (step) redirect(step);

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

      <FamilyList kids={family.children} current={family.session.acting?.id} />

      <ButtonLink href={family.session.acting ? "/switch" : "/parent"} tone="plain" className="mt-auto">I&apos;m the parent</ButtonLink>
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
