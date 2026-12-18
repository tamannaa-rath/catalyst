import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Screen } from "@/components/ui";
import { familySession, setupStep } from "@/lib/family";
import { Handover } from "./Handover";

// P4 → P5 → P6 · Pass the phone to each child to pick a secret picture + PIN, one after another.
export default function HandoverPage({ searchParams }: { searchParams: Promise<{ kids?: string; reset?: string }> }) {
  return (
    <Screen>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Loading…</p>}>
        <Queue searchParams={searchParams} />
      </Suspense>
    </Screen>
  );
}

async function Queue({ searchParams }: { searchParams: Promise<{ kids?: string; reset?: string }> }) {
  const f = await familySession();
  if (!f) redirect("/login");
  if (f.session.acting) redirect("/switch");
  const step = setupStep(f);
  if (step) redirect(step);

  const { kids = "", reset } = await searchParams;
  const wanted = kids.split(",");
  const queue = f.children.filter((c) => wanted.includes(c.id)).sort((a, b) => wanted.indexOf(a.id) - wanted.indexOf(b.id));
  if (!queue.length) redirect("/parent");
  return <Handover queue={queue.map(({ id, name }) => ({ id, name }))} reset={reset === "1"} />;
}
