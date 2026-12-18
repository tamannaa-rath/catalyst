import { redirect } from "next/navigation";
import { Flame } from "@/components/Flame";
import { ButtonLink, Card } from "@/components/ui";
import { getSession, safeNext } from "@/lib/session";
import { LoginShell, type NextParams } from "../LoginShell";

// T3 · You're in
export default function WelcomePage({ searchParams }: { searchParams: NextParams }) {
  return (
    <LoginShell>
      <Welcome searchParams={searchParams} />
    </LoginShell>
  );
}

async function Welcome({ searchParams }: { searchParams: NextParams }) {
  const next = safeNext((await searchParams).next);
  const s = await getSession();
  if (!s || s.stage !== "ready" || s.owner.role !== "teacher") redirect("/login");
  return (
    <Card className="mt-8 items-center text-center">
      <Flame size={72} />
      <h1 className="text-[32px] leading-tight font-extrabold">You&apos;re in, {s.owner.name}!</h1>
      <p className="font-semibold text-muted">Your classes are ready. Next time, just your phone number and password.</p>
      <ButtonLink href={next ?? "/teacher"}>Go to my classes</ButtonLink>
    </Card>
  );
}
