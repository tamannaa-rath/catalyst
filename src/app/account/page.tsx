import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Button, Card, Screen } from "@/components/ui";
import { getMe } from "@/lib/session";
import { initials } from "@/lib/teacher";
import { logOut } from "@/app/login/actions";

// Tapping your initials (teachers): who you're logged in as, log out, and the demo clock.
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
      <Link href="/demo" className="rounded-2xl bg-marigold-wash p-4 font-extrabold text-ink no-underline">Demo clock: jump to the next school day ›</Link>
      <form action={logOut} className="mt-auto">
        <Button type="submit" tone="plain">Log out</Button>
      </form>
    </>
  );
}
