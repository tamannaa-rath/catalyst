import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Screen } from "@/components/ui";
import { familySession, setupStep } from "@/lib/family";
import { ParentHeader } from "../ParentHeader";
import { ConfirmChildren } from "./ConfirmChildren";

// P2 · Are these your children? + consent (first login)
export default function SetupPage() {
  return (
    <Screen>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Loading…</p>}>
        <Setup />
      </Suspense>
    </Screen>
  );
}

async function Setup() {
  const f = await familySession();
  if (!f) redirect("/login");
  if (f.session.acting) redirect("/switch");
  if (f.consented) redirect(setupStep(f) ?? "/parent");
  const phone = f.session.owner.phone ? `+91 ••••• ${f.session.owner.phone.slice(-5)}` : "your phone";
  return (
    <>
      <ParentHeader name={f.session.owner.name} />
      <div>
        <h1 className="text-[32px] leading-tight font-extrabold">Are these your children?</h1>
        <p className="font-semibold text-muted">From your school&apos;s records for {phone}.</p>
      </div>
      <ConfirmChildren kids={f.all.map(({ id, name, grade, className }) => ({ id, name, grade, className }))} />
    </>
  );
}
