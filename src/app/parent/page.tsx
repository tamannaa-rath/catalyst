import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FamilyList } from "@/components/FamilyList";
import { Card, Screen } from "@/components/ui";
import { familySession } from "@/lib/family";
import { logOut } from "@/app/login/actions";

// Parent home (for now): pass the phone to a child. The weekly report and children tab arrive in Phase 5.
export default function ParentHome() {
  return (
    <Screen>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Loading…</p>}>
        <Home />
      </Suspense>
    </Screen>
  );
}

async function Home() {
  const family = await familySession();
  if (!family) redirect("/login");
  if (family.session.acting) redirect("/student");
  const me = family.session.owner;
  return (
    <>
      <div className="flex items-center justify-between">
        <span className="font-heading text-2xl font-extrabold text-brand">Catalyst</span>
        <span className="flex size-11 items-center justify-center rounded-full bg-marigold-soft font-heading text-lg font-extrabold">{me.name.charAt(0)}</span>
      </div>
      <div>
        <h1 className="text-[32px] leading-tight font-extrabold">Hi {me.name.split(" ")[0]}!</h1>
        <p className="font-semibold text-muted">Who&apos;s practising? Pass the phone, and they log in with their secret picture.</p>
      </div>
      <FamilyList kids={family.children} />
      <Card>
        <p className="font-semibold text-muted">Your weekly report and the Children tab arrive in Phase 5.</p>
      </Card>
      <form action={logOut} className="mt-auto">
        <button type="submit" className="min-h-11 w-full font-extrabold text-muted">Log out</button>
      </form>
    </>
  );
}
