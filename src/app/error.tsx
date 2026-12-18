"use client";

import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
import { Flame } from "@/components/Flame";
import { Button, ButtonLink } from "@/components/ui";

// Shown when a page breaks. In production, server errors arrive with their details hidden (just a code),
// so the small line at the bottom only ever shows the code, or a browser-side message like "network error".
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  useEffect(() => {
    console.error(error);
  }, [error]);

  // Fetch the page again from the server, then redraw it (reset alone would redraw the same broken data).
  const retry = () =>
    start(() => {
      router.refresh();
      reset();
    });

  return (
    <main className="mx-auto flex min-h-dvh max-w-97.5 flex-col items-center justify-center gap-3 p-6 text-center">
      <Flame size={72} />
      <h1 className="text-3xl font-extrabold text-brand">Something went wrong</h1>
      <p className="font-semibold text-muted">It&apos;s not you. Try again in a moment.</p>
      <Button onClick={retry} disabled={pending} className="mt-3">
        {pending ? "Trying…" : "Try again"}
      </Button>
      <ButtonLink href="/" tone="plain">Go to the start</ButtonLink>
      <p className="max-w-full text-xs font-semibold break-words text-muted">
        {error.digest ? `Code: ${error.digest}` : error.message || error.name}
      </p>
    </main>
  );
}
