import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Button, Card, Screen } from "@/components/ui";
import { getToday } from "@/lib/db";
import { shortDate } from "@/lib/days";
import { getMe } from "@/lib/session";
import { initials } from "@/lib/teacher";
import { logOut } from "@/app/login/actions";

// Tapping your initials: who you're logged in as, log out, and the demo tools.
export default function AccountPage() {
  return (
    <Screen>
      <Suspense fallback={null}>
        <Account />
      </Suspense>
    </Screen>
  );
}

async function Account() {
  const me = await getMe();
  if (!me) redirect("/login");
  if (me.role === "child") redirect("/switch");
  const today = await getToday();
  return (
    <>
      <Link href={me.role === "teacher" ? "/teacher" : "/parent"} className="flex min-h-11 items-center gap-1 font-extrabold text-brand no-underline">
        <span aria-hidden="true">‹</span> Back
      </Link>
      <Card className="items-center text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-brand font-heading text-2xl font-extrabold text-white">{initials(me.name)}</span>
        <h1 className="text-2xl font-extrabold">{me.name}</h1>
        <p className="font-semibold text-muted">{me.role === "teacher" ? "Teacher" : "Parent"} · +91 ••••• {me.phone?.slice(-5)}</p>
      </Card>
      <Link
        href="/demo"
        className="flex items-center gap-3 rounded-[22px] bg-marigold-wash p-4 text-ink no-underline shadow-[0_4px_0_var(--color-marigold-soft)]"
      >
        <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-marigold-soft text-xl">
          🗓️
        </span>
        <span className="flex flex-1 flex-col">
          <span className="font-extrabold">Demo tools</span>
          <span className="text-sm font-semibold text-muted">Demo date: {shortDate(today)}</span>
          <span className="text-[13px] font-semibold text-muted">Next school day · replay setup · reset</span>
        </span>
        <span aria-hidden="true" className="text-2xl font-extrabold text-muted">›</span>
      </Link>
      <form action={logOut} className="mt-auto">
        <Button type="submit" tone="plain">Log out</Button>
      </form>
    </>
  );
}
