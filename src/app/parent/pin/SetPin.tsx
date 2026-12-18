"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { DemoHint } from "@/components/DemoHint";
import { PinPad } from "@/components/PinPad";
import { ErrorBox } from "@/components/SecretPicker";
import { setParentPin } from "../actions";

export function SetPin({ hint }: { hint: string | null }) {
  const router = useRouter();
  const [first, setFirst] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();

  return (
    <>
      <DemoHint text={hint} />
      <PinPad key={first ? "again" : "create"} label={first ? "Type the same 4 numbers again" : "Choose 4 numbers"} disabled={busy} wrong={!!error}
        onComplete={(pin) => {
          if (!first) { setFirst(pin); setError(null); return; }
          if (pin !== first) { setFirst(null); setError("Those didn't match. Choose your 4 numbers again."); return; }
          start(async () => {
            const r = await setParentPin(pin);
            if (r.ok) router.push(r.next ?? "/parent");
            else { setFirst(null); setError(r.error); }
          });
        }} />
      <ErrorBox message={error} />
    </>
  );
}
