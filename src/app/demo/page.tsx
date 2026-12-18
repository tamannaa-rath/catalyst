import Link from "next/link";
import { Suspense } from "react";
import { Flame } from "@/components/Flame";
import { Button, ButtonLink, Card, Screen } from "@/components/ui";
import { getToday } from "@/lib/db";
import { shortDate } from "@/lib/days";
import { getMe } from "@/lib/session";
import { nextDay, replayParentSetup, resetDemo } from "./actions";

// Demo tools: the demo clock (everything in Catalyst uses this date as "today") and the demo accounts.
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

      <Card>
        <h2 className="text-xl font-extrabold">Demo accounts</h2>
        <ul className="flex flex-col gap-2 text-sm font-semibold">
          <li><b>Ms. Rao</b> (teacher): +91 99887 76655 · password <b>chalk2026</b></li>
          <li><b>Mr. Khan</b> (new teacher): +91 91234 56789 · code <b>123456</b>, then he creates a password</li>
          <li><b>Neha Sharma</b> (parent): +91 98765 43210 · code <b>123456</b> · parent PIN <b>1234</b></li>
          <li><b>On Neha&apos;s phone:</b> Riya star 1111 · Arjun kite 2222 · Meera is new: Neha adds her in the Children tab</li>
        </ul>
        <p className="text-sm font-semibold">
          Class 7B already has three school days of lessons and quizzes, so Ms. Rao&apos;s summary and Riya&apos;s revision
          have something to show from the start.
        </p>
        <p className="text-[13px] font-bold text-muted">Tip: use a normal window for the teacher and a private window for the family phone.</p>
        <ButtonLink href="/login">Go to login</ButtonLink>
      </Card>

      <Link href="/" className="text-center font-extrabold text-brand no-underline">Catalyst home</Link>
    </Screen>
  );
}

// The clock and resets change the demo for everyone, so they need a login.
async function Tools() {
  if (!(await getMe())) {
    return (
      <p className="rounded-[22px] bg-marigold-wash p-4 font-semibold shadow-[0_4px_0_var(--color-marigold-soft)]">
        Log in with a demo account below to use the demo clock and resets.
      </p>
    );
  }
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
