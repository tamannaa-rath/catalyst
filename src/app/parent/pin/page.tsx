import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Screen } from "@/components/ui";
import { parentPinHint } from "@/lib/demoHints";
import { familySession } from "@/lib/family";
import { ParentHeader } from "../ParentHeader";
import { SetPin } from "./SetPin";

// P3 · Set a parent PIN (last step of first-time setup)
export default function PinPage() {
  return (
    <Screen>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Loading…</p>}>
        <Pin />
      </Suspense>
    </Screen>
  );
}

async function Pin() {
  const f = await familySession();
  if (!f) redirect("/login");
  if (f.session.acting) redirect("/switch");
  if (!f.consented) redirect("/parent/setup");
  if (f.hasPin) redirect("/parent");
  return (
    <>
      <ParentHeader name={f.session.owner.name} />
      <div>
        <p className="text-sm font-extrabold text-muted">Last step</p>
        <h1 className="text-[32px] leading-tight font-extrabold">Set a parent PIN</h1>
        <p className="font-semibold text-muted">Your children will use this phone too. This PIN keeps them out of your account and each other&apos;s.</p>
      </div>
      <SetPin hint={parentPinHint(f.session.owner.phone)} />
    </>
  );
}
