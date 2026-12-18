"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { PinPad } from "@/components/PinPad";
import { DemoHint } from "@/components/DemoHint";
import { Button } from "@/components/ui";
import { backToParent } from "@/app/family/actions";

// "I'm the parent" → parent PIN, so children can't open the parent's account.
export function ParentGate({ hint }: { hint: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [busy, start] = useTransition();

  if (!open) return <Button tone="plain" className="mt-auto" onClick={() => setOpen(true)}>I&apos;m the parent</Button>;
  return (
    <div className="flex flex-col gap-3 rounded-[22px] bg-white p-4 shadow-[0_4px_0_var(--color-line)]">
      <p className="text-[12px] font-extrabold tracking-wide text-muted">FOR GROWN-UPS</p>
      <h2 className="text-2xl font-extrabold">Parent PIN</h2>
      <p className="font-semibold text-muted">Enter your parent PIN to open your dashboard.</p>
      <DemoHint text={hint} />
      <PinPad label="Parent PIN" disabled={busy || locked} wrong={!!error}
        onComplete={(pin) => start(async () => {
          const r = await backToParent(pin);
          if (r.ok) router.push("/parent");
          else { setError(r.error); setLocked(!!r.locked); }
        })} />
      {error && <p role="alert" className="rounded-2xl bg-oops-bg p-3 text-center font-bold text-oops-ink">{error}</p>}
      <button type="button" onClick={() => setOpen(false)} className="min-h-11 font-extrabold text-muted">Cancel</button>
    </div>
  );
}
