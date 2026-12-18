import { Flame } from "@/components/Flame";
import { Suspense } from "react";
import { logOut } from "@/app/login/actions";
import { Button, ButtonLink } from "@/components/ui";
import { getSession } from "@/lib/session";

const STEPS = [
  {
    who: "Teacher",
    time: "30 seconds",
    what: "Types, says or photographs today's lesson. Catalyst writes the questions from the class's own chapter, and a second AI checks each one before it goes out.",
    tone: "bg-white shadow-[0_4px_0_var(--color-brand-soft)]",
  },
  {
    who: "Child",
    time: "5 minutes",
    what: "Opens the WhatsApp link on the family phone, picks their secret picture and plays. Yesterday's mistakes come back as revision until they stick.",
    tone: "bg-marigold-wash shadow-[0_4px_0_var(--color-marigold-soft)]",
  },
  {
    who: "Parent",
    time: "Once a week",
    what: "Gets a short report in English and Hindi: what was learned, what's still shaky, and one thing to do at home.",
    tone: "bg-mint-wash shadow-[0_4px_0_var(--color-mint-soft)]",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-97.5 flex-col gap-5 p-6">
      <header className="flex flex-col items-center gap-2 pt-6 text-center">
        <Flame size={88} />
        <h1 className="font-heading text-5xl font-extrabold text-brand">Catalyst</h1>
        <p className="text-lg font-semibold text-muted">5 minutes a day. Keep your streak lit.</p>
      </header>

      <p className="text-center font-semibold">
        A daily quiz for Indian schools that works on one shared family phone, with no app to install.
      </p>

      <ol className="flex flex-col gap-3">
        {STEPS.map((s) => (
          <li key={s.who} className={`rounded-[22px] p-4 ${s.tone}`}>
            <p className="flex items-baseline justify-between gap-2">
              <span className="text-xl font-extrabold">{s.who}</span>
              <span className="text-sm font-bold text-muted">{s.time}</span>
            </p>
            <p className="mt-1 text-sm font-semibold">{s.what}</p>
          </li>
        ))}
      </ol>

      <Suspense fallback={<TryIt />}>
        <Start />
      </Suspense>
      <p className="text-center text-xs font-semibold text-muted">
        Everyone here is made up. No real children&apos;s data is used.
      </p>
    </main>
  );
}

function TryIt() {
  return (
    <div className="flex flex-col gap-2">
      <ButtonLink href="/login">Try it with the demo accounts</ButtonLink>
      <p className="text-center text-sm font-semibold text-muted">The login screens show each demo phone number, password and PIN.</p>
    </div>
  );
}

// Logged in already (sessions last 30 days)? Say who, so "Try it" doesn't seem to skip the login.
async function Start() {
  const s = await getSession();
  if (s?.stage !== "ready") return <TryIt />;
  const who = s.acting ?? s.owner;
  const home = s.acting ? "/student" : s.owner.role === "teacher" ? "/teacher" : "/parent";
  return (
    <div className="flex flex-col gap-2">
      <p className="text-center font-semibold">
        You&apos;re logged in as <b>{who.name}</b>
        {s.acting && <> on {s.owner.name}&apos;s phone</>}.
      </p>
      <ButtonLink href={home}>Continue as {who.name}</ButtonLink>
      <form action={logOut}>
        <Button type="submit" tone="plain">Log out and try another account</Button>
      </form>
    </div>
  );
}
