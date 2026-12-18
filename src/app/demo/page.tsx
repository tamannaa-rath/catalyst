import Link from "next/link";
import { Suspense } from "react";
import { Flame } from "@/components/Flame";
import { Button, Card, Screen } from "@/components/ui";
import { getToday } from "@/lib/db";
import { shortDate } from "@/lib/days";
import { redirect } from "next/navigation";
import { getMe } from "@/lib/session";
import { nextDay, replayParentSetup, resetDemo } from "./actions";

// Demo tools, for logged-in demo users: the demo clock (everything in Catalyst uses this date as "today") and resets.
export default function DemoPage() {
  return (
    <Screen>
      <header className="flex items-center gap-3">
        <Flame size={44} />
        <div>
          <h1 className="text-3xl leading-none font-extrabold text-brand">Demo tools</h1>
          <p className="text-sm font-semibold text-muted">For trying Catalyst. Not part of the real app.</p>
        </div>
      </header>

      <Suspense fallback={<p className="font-semibold text-muted">Loading…</p>}>
        <Tools />
      </Suspense>


      <Link href="/account" className="text-center font-extrabold text-brand no-underline">‹ Back</Link>
    </Screen>
  );
}

// The clock and resets change the demo for everyone, so they need a login.
async function Tools() {
  if (!(await getMe())) redirect("/login"); // the login page shows the demo accounts
  return (
    <>
      <Clock />
      <Card>
        <h2 className="text-xl font-extrabold">Replay the parent&apos;s first-time setup</h2>
        <p className="text-sm font-semibold text-muted">
          Puts Neha&apos;s family back to &quot;never logged in&quot;: she confirms her children, sets her parent PIN and passes
          the phone to each child. Quiz history and streaks stay. Logs Neha out.
        </p>
        <form action={replayParentSetup}>
          <Button type="submit" tone="plain">Replay first-time setup</Button>
        </form>
      </Card>
      <Card>
        <h2 className="text-xl font-extrabold">Reset the demo</h2>
        <p className="text-sm font-semibold text-muted">
          Back to the start: the demo accounts, three days of 7B history, and today&apos;s date. Removes every quiz,
          chapter and change made since. Logs everyone out.
        </p>
        <form action={resetDemo}>
          <Button type="submit" tone="plain">Reset the demo</Button>
        </form>
      </Card>
    </>
  );
}

async function Clock() {
  const today = await getToday();
  return (
    <div className="flex items-center gap-3 rounded-[22px] bg-marigold-wash p-4 shadow-[0_4px_0_var(--color-marigold-soft)]">
      <div className="flex-1">
        <p className="text-[12px] font-extrabold tracking-wide text-muted">DEMO CLOCK</p>
        <p className="font-heading text-2xl leading-tight font-extrabold">{shortDate(today)}</p>
      </div>
      <form action={nextDay} className="shrink-0">
        <Button type="submit" tone="marigold" className="min-h-12 px-4 text-lg whitespace-nowrap">Next day →</Button>
      </form>
    </div>
  );
}
