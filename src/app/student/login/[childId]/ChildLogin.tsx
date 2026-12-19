"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { DemoHint } from "@/components/DemoHint";
import { PinPad } from "@/components/PinPad";
import { ErrorBox, NewSecret, Pictures } from "@/components/SecretPicker";
import type { Picture as PictureName } from "@/lib/pictures";
import { checkParentPin, childLogin, resetChildLogin, type FamilyResult } from "@/app/family/actions";

type Step = "login" | "gate" | "new";

// S2 · Tap secret picture + PIN. S2b · Forgot? → grown-up enters parent PIN → child picks a new picture + PIN.
export function ChildLogin({ childId, name, hint, parentHint }: { childId: string; name: string; hint: string | null; parentHint: string | null }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("login");
  const [picture, setPicture] = useState<PictureName | null>(null);
  const [parentPin, setParentPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [busy, start] = useTransition();

  const done = (r: FamilyResult) => {
    if (r.ok) return router.push("/student");
    setError(r.error);
    setLocked(!!r.locked);
  };

  if (step === "login") {
    return (
      // Tighter spacing than other screens: the pictures and the keypad both fit on a 360×800 phone.
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-soft font-heading text-2xl font-extrabold">{name.charAt(0)}</span>
          <h1 className="text-[28px] leading-tight font-extrabold">Hi {name}!</h1>
        </div>
        <DemoHint text={hint} />
        <p className="text-sm font-extrabold text-muted">1. Tap your secret picture</p>
        <Pictures compact selected={picture} onPick={(p) => { setPicture(p); setError(null); }} />
        <div className={picture ? "" : "pointer-events-none opacity-40"}>
          <PinPad label="2. Your 4 numbers" disabled={!picture || busy || locked} wrong={!!error}
            onComplete={(pin) => start(async () => done(await childLogin(childId, picture!, pin)))} />
        </div>
        <ErrorBox message={error} />
        <button type="button" onClick={() => { setStep("gate"); setError(null); }} className="min-h-11 font-extrabold text-brand">
          Forgot? Ask a grown-up
        </button>
      </div>
    );
  }

  if (step === "gate") {
    return (
      <>
        <p className="text-[12px] font-extrabold tracking-wide text-muted">FOR GROWN-UPS</p>
        <h1 className="text-[30px] leading-tight font-extrabold">Help {name} log in</h1>
        <p className="font-semibold text-muted">Enter your parent PIN. Then {name} picks a new secret picture and 4 numbers. Streaks and progress stay.</p>
        <DemoHint text={parentHint} />
        <PinPad label="Parent PIN" disabled={busy || locked} wrong={!!error}
          onComplete={(pin) => start(async () => {
            const r = await checkParentPin(pin);
            if (r.ok) { setParentPin(pin); setError(null); setStep("new"); }
            else { setError(r.error); setLocked(!!r.locked); }
          })} />
        <ErrorBox message={error} />
        <button type="button" onClick={() => { setStep("login"); setError(null); }} className="min-h-11 font-extrabold text-muted">Back</button>
      </>
    );
  }

  return (
    <NewSecret name={name} busy={busy} error={error}
      onDone={(pic, pin) => start(async () => {
        const r = await resetChildLogin(childId, parentPin, pic, pin);
        if (r.ok) router.push("/student");
        else { setError(r.error); setStep("gate"); }
      })} />
  );
}
