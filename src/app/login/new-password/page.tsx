import { redirect } from "next/navigation";
import { passwordHint } from "@/lib/demoHints";
import { getSession, safeNext } from "@/lib/session";
import { NewPasswordForm } from "../forms";
import { LoginShell, type NextParams } from "../LoginShell";

// T2a · First login: create password (also used after "Forgot password?")
export default function NewPasswordPage({ searchParams }: { searchParams: NextParams }) {
  return (
    <LoginShell>
      <NewPassword searchParams={searchParams} />
    </LoginShell>
  );
}

async function NewPassword({ searchParams }: { searchParams: NextParams }) {
  const next = safeNext((await searchParams).next) ?? "";
  const s = await getSession();
  if (!s || s.stage !== "new_password") redirect("/login");
  return (
    <>
      <div>
        <p className="text-sm font-extrabold text-muted">{s.resetting ? "Reset your password" : "First login · last step"}</p>
        <h1 className="text-[32px] leading-tight font-extrabold">{s.resetting ? "Choose a new password" : "Create your password"}</h1>
        <p className="font-semibold text-muted">You&apos;ll use it with your phone number each time you log in. Only you know it, not your school.</p>
      </div>
      <NewPasswordForm next={next} demoHint={s.resetting ? null : passwordHint(s.owner.phone, s.owner.name)} />
    </>
  );
}
