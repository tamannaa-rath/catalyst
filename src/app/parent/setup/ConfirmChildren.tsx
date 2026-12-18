"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { confirmChildren } from "../actions";

type Kid = { id: string; name: string; grade: number; className: string };

// P2: tap a child to switch between "My child" and "Not mine", tick consent, confirm.
export function ConfirmChildren({ kids }: { kids: Kid[] }) {
  const [mine, setMine] = useState<Record<string, boolean>>(() => Object.fromEntries(kids.map((k) => [k.id, true])));
  const [consent, setConsent] = useState(false);
  const n = kids.filter((k) => mine[k.id]).length;
  const label = n === 0 ? "Pick at least one child" : consent ? `Confirm ${n} ${n === 1 ? "child" : "children"}` : "Tick the box to continue";

  if (!kids.length) {
    return <p className="rounded-2xl bg-marigold-wash p-4 font-semibold">Your school hasn&apos;t linked any children to this number yet. Ask the school office to add them.</p>;
  }

  return (
    <form action={confirmChildren} className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        {kids.map((k) => {
          const yes = mine[k.id];
          return (
            <label key={k.id} className={`flex min-h-18 cursor-pointer items-center gap-4 rounded-[22px] border-3 bg-white px-4 py-3 shadow-[0_4px_0_var(--color-line)] ${yes ? "border-brand" : "border-line"}`}>
              <input type="checkbox" name="mine" value={k.id} checked={yes} onChange={() => setMine({ ...mine, [k.id]: !yes })} className="sr-only" />
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-soft font-heading text-2xl font-extrabold">{k.name.charAt(0)}</span>
              <span className="flex flex-1 flex-col">
                <span className="font-heading text-2xl leading-tight font-extrabold">{k.name}</span>
                <span className="text-sm font-bold text-muted">Grade {k.grade} · {k.className}</span>
              </span>
              <span className={`rounded-full px-3 py-1 text-[13px] font-extrabold ${yes ? "bg-mint-wash text-go-dark" : "bg-oops-bg text-oops-ink"}`}>
                {yes ? "My child" : "Not mine"}
              </span>
            </label>
          );
        })}
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-[22px] bg-white p-4 shadow-[0_4px_0_var(--color-line)]">
        <input type="checkbox" name="consent" value="yes" checked={consent} onChange={(e) => setConsent(e.target.checked)}
          className="mt-1 size-6 shrink-0 accent-brand" />
        <span className="font-semibold">
          I&apos;m their parent or guardian, and I agree that the school and Catalyst can use their quiz answers to help them learn.
        </span>
      </label>
      <details className="px-1 text-sm font-semibold text-muted">
        <summary className="min-h-11 cursor-pointer font-extrabold text-brand">How we use data</summary>
        Only quiz answers are saved. Your child&apos;s teacher sees how the class did and who hasn&apos;t practised. You see
        your own child&apos;s progress. Nobody else sees scores, and Catalyst never ranks children. You can ask the school to
        delete your child&apos;s answers at any time.
      </details>

      <Button type="submit" disabled={n === 0 || !consent}>{label}</Button>
    </form>
  );
}
