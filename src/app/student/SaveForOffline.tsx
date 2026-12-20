"use client";

import { useEffect, useState } from "react";
import type { Pack } from "@/lib/offlinePack";
import { getSaved, savePack } from "@/lib/offlineStore";

type State = { s: "saving" } | { s: "saved" } | { s: "failed"; why: string };

// Saves today's quiz on the phone, so it can be played even if the signal goes. Always says what it's doing.
export function SaveForOffline() {
  const [state, setState] = useState<State>({ s: "saving" });

  useEffect(() => {
    let live = true;
    const done = (next: State) => live && setState(next);
    fetch("/api/offline/pack", { cache: "no-store" })
      .then(async (r) => {
        const body = (await r.json().catch(() => null)) as { pack?: Pack | null; error?: string } | null;
        if (!r.ok) return done({ s: "failed", why: body?.error ?? `error ${r.status}` });
        if (!body?.pack) return done({ s: "failed", why: "no quiz to save yet" });
        savePack(body.pack);
        done(getSaved(body.pack.quizId) ? { s: "saved" } : { s: "failed", why: "this browser won't store it" });
      })
      .catch(() => done({ s: "failed", why: "no signal" }));
    return () => {
      live = false;
    };
  }, []);

  const text =
    state.s === "saving"
      ? "Saving today's quiz on this phone…"
      : state.s === "saved"
        ? "Saved on this phone. You can play today's quiz even without signal."
        : "Couldn't save today's quiz for offline. It'll try again next time.";
  return (
    <p
      role="status"
      className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-bold text-muted shadow-[0_3px_0_var(--color-line)]"
    >
      <span aria-hidden="true" className={state.s === "saving" ? "animate-pulse" : ""}>
        {state.s === "saved" ? "📥" : state.s === "saving" ? "⏳" : "⚠️"}
      </span>
      <span>
        {text}
        {state.s === "failed" && <span className="block text-xs font-semibold">({state.why})</span>}
      </span>
    </p>
  );
}
