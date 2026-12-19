import { redirect } from "next/navigation";
import { Suspense } from "react";
import { childHint, parentPinHint } from "@/lib/demoHints";
import { familySession } from "@/lib/family";
import { ChildLogin } from "./ChildLogin";

// S2 · A child logs in on the family phone with their secret picture + 4 numbers.
export default function ChildLoginPage({ params }: { params: Promise<{ childId: string }> }) {
  return (
    // Like <Screen>, with less padding, so the pictures and the keypad fit without scrolling.
    <main className="mx-auto flex min-h-dvh w-full max-w-97.5 flex-col gap-3 px-5 py-4">
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Loading…</p>}>
        <Login params={params} />
      </Suspense>
    </main>
  );
}

async function Login({ params }: { params: Promise<{ childId: string }> }) {
  const { childId } = await params;
  const family = await familySession();
  if (!family) redirect("/login");
  const child = family.children.find((c) => c.id === childId);
  if (!child) redirect("/switch");
  if (family.session.acting?.id === child.id) redirect("/student"); // already logged in as this child
  const parentPhone = family.session.owner.phone;
  return (
    <ChildLogin key={child.id} childId={child.id} name={child.name}
      hint={childHint(parentPhone, child.name)} parentHint={parentPinHint(parentPhone)} />
  );
}
