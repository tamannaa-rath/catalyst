import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink, Screen } from "@/components/ui";
import { familySession, setupStep } from "@/lib/family";
import { ParentHeader } from "../../ParentHeader";
import { ParentTabs } from "../../ParentTabs";

// P9 · One child: their login (never shown, only whether it's set), hand over, set up or reset.
export default function ChildPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Screen>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Loading…</p>}>
        <Child params={params} />
      </Suspense>
    </Screen>
  );
}

async function Child({ params }: { params: Promise<{ id: string }> }) {
  const f = await familySession();
  if (!f) redirect("/login");
  if (f.session.acting) redirect("/student");
  const step = setupStep(f);
  if (step) redirect(step);
  const { id } = await params;
  const k = f.children.find((c) => c.id === id);
  if (!k) redirect("/parent/children");

  return (
    <>
      <ParentHeader name={f.session.owner.name} />
      <Link href="/parent/children" className="flex min-h-11 items-center gap-1 font-extrabold text-brand no-underline">
        <span aria-hidden="true">‹</span> Your children
      </Link>
      <div className="flex items-center gap-4">
        <span className="flex size-16 items-center justify-center rounded-full bg-brand-soft font-heading text-3xl font-extrabold">{k.name.charAt(0)}</span>
        <div>
          <h1 className="text-[32px] leading-tight font-extrabold">{k.name}</h1>
          <p className="font-bold text-muted">Grade {k.grade} · {k.className}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-[22px] bg-white p-4 shadow-[0_4px_0_var(--color-line)]">
        <span className="text-[12px] font-extrabold tracking-wide text-muted">{k.name.toUpperCase()}&apos;S LOGIN</span>
        <p className="text-lg font-extrabold">{k.ready ? "Secret picture + 4-digit PIN" : "Not set up yet"}</p>
        <p className="font-semibold text-muted">{k.ready ? `Only ${k.name} knows them.` : `Takes ${k.name} about a minute.`}</p>
        {k.ready ? (
          <>
            <ButtonLink href={`/student/login/${k.id}`}>Hand to {k.name}</ButtonLink>
            <ButtonLink href={`/parent/handover?kids=${k.id}&reset=1`} tone="plain">Reset login</ButtonLink>
          </>
        ) : (
          <ButtonLink href={`/parent/handover?kids=${k.id}`}>Set up now</ButtonLink>
        )}
      </div>
      <ParentTabs active="children" />
    </>
  );
}
