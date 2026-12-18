import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FamilyList } from "@/components/FamilyList";
import { Screen } from "@/components/ui";
import { parentPinHint } from "@/lib/demoHints";
import { familySession } from "@/lib/family";
import { ParentGate } from "./ParentGate";

// P10 · Who's using the phone? Another child logs in with their own picture + PIN;
// switching back to the parent needs the parent PIN.
export default function SwitchPage() {
  return (
    <Screen>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Loading…</p>}>
        <Switch />
      </Suspense>
    </Screen>
  );
}

async function Switch() {
  const family = await familySession();
  if (!family) redirect("/login");
  if (!family.session.acting) redirect("/parent");
  return (
    <>
      <h1 className="text-[32px] leading-tight font-extrabold">Who&apos;s using the phone?</h1>
      <FamilyList kids={family.children} current={family.session.acting.id} />
      <ParentGate hint={parentPinHint(family.session.owner.phone)} />
    </>
  );
}
