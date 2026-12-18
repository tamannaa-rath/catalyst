import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Button, Screen } from "@/components/ui";
import { familySession, setupStep } from "@/lib/family";
import { addChild, notMyChild } from "../actions";
import { ParentHeader } from "../ParentHeader";
import { ParentTabs } from "../ParentTabs";

// P8 · Children tab: your children, plus any the school newly added to your number (NEW).
export default function ChildrenPage() {
  return (
    <Screen>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Loading…</p>}>
        <Children />
      </Suspense>
    </Screen>
  );
}

async function Children() {
  const f = await familySession();
  if (!f) redirect("/login");
  if (f.session.acting) redirect("/student");
  const step = setupStep(f);
  if (step) redirect(step);

  return (
    <>
      <ParentHeader name={f.session.owner.name} />
      <h1 className="text-[32px] leading-tight font-extrabold">Your children</h1>
      <div className="flex flex-col gap-3">
        {f.all.map((k) =>
          k.confirmed ? (
            <Link key={k.id} href={`/parent/children/${k.id}`}
              className="flex min-h-18 items-center gap-4 rounded-[22px] bg-white px-4 py-3 text-ink no-underline shadow-[0_4px_0_var(--color-line)] active:translate-y-1 active:shadow-none">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-soft font-heading text-2xl font-extrabold">{k.name.charAt(0)}</span>
              <span className="flex flex-1 flex-col">
                <span className="font-heading text-2xl leading-tight font-extrabold">{k.name} <span className="text-base text-muted">· Grade {k.grade}</span></span>
                <span className="text-sm font-bold text-muted">{k.ready ? "Secret picture + PIN set" : "Login not set up yet"}</span>
              </span>
              <span aria-hidden="true" className="text-2xl font-extrabold text-brand">›</span>
            </Link>
          ) : (
            <div key={k.id} className="flex flex-col gap-3 rounded-[22px] border-3 border-marigold bg-white p-4 shadow-[0_4px_0_var(--color-line)]">
              <div className="flex items-center gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-marigold-soft font-heading text-2xl font-extrabold">{k.name.charAt(0)}</span>
                <span className="flex flex-1 flex-col">
                  <span className="font-heading text-2xl leading-tight font-extrabold">{k.name} <span className="text-base text-muted">· Grade {k.grade}</span></span>
                  <span className="text-sm font-bold text-muted">Added by your school with this phone number</span>
                </span>
                <span className="rounded-full bg-marigold px-2.5 py-1 text-[12px] font-extrabold">NEW</span>
              </div>
              <p className="font-extrabold">Is {k.name} your child?</p>
              <div className="flex gap-3">
                <form action={notMyChild} className="flex-1">
                  <input type="hidden" name="childId" value={k.id} />
                  <Button type="submit" tone="plain" className="min-h-12 px-3"><span className="text-base whitespace-nowrap">Not mine</span></Button>
                </form>
                <form action={addChild} className="flex-[1.5]">
                  <input type="hidden" name="childId" value={k.id} />
                  <Button type="submit" className="min-h-12 px-3"><span className="text-base whitespace-nowrap">Yes, add {k.name}</span></Button>
                </form>
              </div>
            </div>
          ),
        )}
        {f.all.length === 0 && <p className="rounded-2xl bg-marigold-wash p-4 font-semibold">No children are linked to this number yet. Ask your school office to add them.</p>}
      </div>
      <ParentTabs active="children" />
    </>
  );
}
