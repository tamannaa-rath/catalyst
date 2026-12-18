import { redirect } from "next/navigation";
import { getSession, safeNext } from "@/lib/session";
import { PhoneForm } from "./forms";
import { LoginShell, type NextParams } from "./LoginShell";

// 1 · Everyone starts here: one login screen, routed by phone number.
export default function LoginPage({ searchParams }: { searchParams: NextParams }) {
  return (
    <LoginShell>
      <Phone searchParams={searchParams} />
    </LoginShell>
  );
}

async function Phone({ searchParams }: { searchParams: NextParams }) {
  const next = safeNext((await searchParams).next) ?? "";
  const s = await getSession();
  if (s?.stage === "ready") redirect(next || (s.acting ? "/student" : s.owner.role === "teacher" ? "/teacher" : "/parent"));
  return (
    <>
      <div>
        <h1 className="text-[34px] leading-tight font-extrabold">Welcome to Catalyst</h1>
        <p className="font-semibold text-muted">For parents and teachers. Start with the phone number your school has.</p>
      </div>
      <PhoneForm next={next} />
    </>
  );
}
