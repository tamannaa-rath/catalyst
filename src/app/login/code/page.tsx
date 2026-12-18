import { redirect } from "next/navigation";
import { DemoHint } from "@/components/DemoHint";
import { DEMO_CODE } from "@/lib/auth";
import { getSession, safeNext } from "@/lib/session";
import { startOver } from "../actions";
import { CodeForm } from "../forms";
import { LoginShell, maskPhone, type NextParams } from "../LoginShell";

// One-time code: parents, new teachers, and teachers who forgot their password.
export default function CodePage({ searchParams }: { searchParams: NextParams }) {
  return (
    <LoginShell>
      <Code searchParams={searchParams} />
    </LoginShell>
  );
}

async function Code({ searchParams }: { searchParams: NextParams }) {
  const next = safeNext((await searchParams).next) ?? "";
  const s = await getSession();
  if (!s || s.stage !== "code") redirect("/login");
  return (
    <>
      <div>
        <h1 className="text-[32px] leading-tight font-extrabold">{s.resetting ? "Reset your password" : "Check your messages"}</h1>
        <p className="font-semibold text-muted">We sent a 6-digit code to {maskPhone(s.owner.phone)}.</p>
      </div>
      <DemoHint text={process.env.DEMO_HINTS === "off" ? null : `Texts aren't sent. The code is always ${DEMO_CODE}.`} />
      <CodeForm next={next} />
      <form action={startOver}>
        <button type="submit" className="min-h-11 w-full font-extrabold text-brand">Use a different number</button>
      </form>
    </>
  );
}
