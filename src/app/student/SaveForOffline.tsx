"use client";

import { useEffect, useState } from "react";
import type { Pack } from "@/lib/offlinePack";
import { savePack } from "@/lib/offlineStore";

// Quietly saves today's quiz on the phone, so it can be played even if the signal goes.
export function SaveForOffline() {
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    let live = true;
    fetch("/api/offline/pack", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { pack: null }))
      .then(({ pack }: { pack: Pack | null }) => {
        if (!pack) return;
        savePack(pack);
        if (live) setSaved(true);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  if (!saved) return null;
  return (
    <p className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-bold text-muted shadow-[0_3px_0_var(--color-line)]">
      <span aria-hidden="true">📥</span> Saved on this phone. You can play today&apos;s quiz even without signal.
    </p>
  );
}
