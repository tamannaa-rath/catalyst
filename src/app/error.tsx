"use client";

import { useEffect } from "react";
import { Flame } from "@/components/Flame";
import { Button, ButtonLink } from "@/components/ui";

// Shown when a page breaks. Never shows the technical error to the person; it goes to the logs instead.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-97.5 flex-col items-center justify-center gap-3 p-6 text-center">
      <Flame size={72} />
      <h1 className="text-3xl font-extrabold text-brand">Something went wrong</h1>
      <p className="font-semibold text-muted">It&apos;s not you. Try again in a moment.</p>
      <Button onClick={reset} className="mt-3">Try again</Button>
      <ButtonLink href="/" tone="plain">Go to the start</ButtonLink>
      {error.digest && <p className="text-xs font-semibold text-muted">Code: {error.digest}</p>}
    </main>
  );
}
