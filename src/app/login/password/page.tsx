import { redirect } from "next/navigation";
import { getSession, safeNext } from "@/lib/session";
import { DemoHint } from "@/components/DemoHint";
import { passwordHint } from "@/lib/demoHints";
import { initials } from "@/lib/teacher";
import { forgotPassword, startOver } from "../actions";
import { PasswordForm } from "../forms";
import { LoginShell, maskPhone, type NextParams } from "../LoginShell";

// T2b · Returning teacher: password
export default function PasswordPage({ searchParams }: { searchParams: NextParams }) {
  return (
    <LoginShell>
      <Password searchParams={searchParams} />
    </LoginShell>
  );
}

async function Password({ searchParams }: { searchParams: NextParams }) {
  const next = safeNext((await searchParams).next) ?? "";
  const s = await getSession();
  if (!s || s.stage !== "password") redirect("/login");
  return (
    <>
      <div className="flex items-center gap-3">
        <span className="flex size-14 items-center justify-center rounded-full bg-brand font-heading text-xl font-extrabold text-white">{initials(s.owner.name)}</span>
        <div>
          <h1 className="text-[28px] leading-tight font-extrabold">Welcome back, {s.owner.name}</h1>
          <p className="text-sm font-semibold text-muted">Teacher · {maskPhone(s.owner.phone)}</p>
        </div>
      </div>
      <DemoHint text={passwordHint(s.owner.phone, s.owner.name)} />
      <PasswordForm next={next} />
      <div className="flex justify-between">
        <form action={startOver}><button type="submit" className="min-h-11 font-extrabold text-muted">Not you?</button></form>
        <form action={forgotPassword}>
          <input type="hidden" name="next" value={next} />
          <button type="submit" className="min-h-11 font-extrabold text-brand">Forgot password?</button>
        </form>
      </div>
    </>
  );
}
