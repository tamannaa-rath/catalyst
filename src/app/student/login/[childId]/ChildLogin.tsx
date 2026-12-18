"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { PinPad } from "@/components/PinPad";
import { Picture, pictureLabel } from "@/components/Picture";
import { DemoHint } from "@/components/DemoHint";
import { Button } from "@/components/ui";
import { PICTURES, type Picture as PictureName } from "@/lib/pictures";
import { checkParentPin, childLogin, resetChildLogin, type FamilyResult } from "@/app/family/actions";

type Step = "login" | "gate" | "newPicture" | "newPin" | "confirmPin";

function Pictures({ onPick, selected }: { onPick: (p: PictureName) => void; selected: PictureName | null }) {
  return (
    <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Secret picture">
      {PICTURES.map((p) => (
        <button key={p} type="button" role="radio" aria-checked={selected === p} aria-label={pictureLabel(p)} onClick={() => onPick(p)}
          className={`flex aspect-square items-center justify-center rounded-2xl bg-white shadow-[0_4px_0_var(--color-line)] ${selected === p ? "ring-4 ring-brand" : ""}`}>
          <Picture name={p} size={48} />
        </button>
      ))}
    </div>
  );
}

function ErrorBox({ message }: { message: string | null }) {
  return message ? <p role="alert" className="rounded-2xl bg-oops-bg p-3 text-center font-bold text-oops-ink">{message}</p> : null;
}

// S2 · Tap secret picture + PIN. S2b · Forgot? → grown-up enters parent PIN → child picks a new picture + PIN.
export function ChildLogin({ childId, name, hint, parentHint }: { childId: string; name: string; hint: string | null; parentHint: string | null }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("login");
  const [picture, setPicture] = useState<PictureName | null>(null);
  const [parentPin, setParentPin] = useState("");
  const [firstPin, setFirstPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [busy, start] = useTransition();

  const done = (r: FamilyResult, onFail?: () => void) => {
    if (r.ok) return router.push("/student");
    setError(r.error);
    setLocked(!!r.locked);
    onFail?.();
  };

  if (step === "login") {
    return (
      <>
        <div className="flex flex-col items-center gap-1 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-brand-soft font-heading text-3xl font-extrabold">{name.charAt(0)}</span>
          <h1 className="text-[32px] leading-tight font-extrabold">Hi {name}!</h1>
        </div>
        <DemoHint text={hint} />
        <p className="font-extrabold text-muted">1. Tap your secret picture</p>
        <Pictures selected={picture} onPick={(p) => { setPicture(p); setError(null); }} />
        <div className={picture ? "" : "pointer-events-none opacity-40"}>
          <PinPad label="2. Your 4 numbers" disabled={!picture || busy || locked} wrong={!!error}
            onComplete={(pin) => start(async () => done(await childLogin(childId, picture!, pin)))} />
        </div>
        <ErrorBox message={error} />
        <button type="button" onClick={() => { setStep("gate"); setError(null); }} className="min-h-11 font-extrabold text-brand">
          Forgot? Ask a grown-up
        </button>
      </>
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
            if (r.ok) { setParentPin(pin); setError(null); setStep("newPicture"); }
            else { setError(r.error); setLocked(!!r.locked); }
          })} />
        <ErrorBox message={error} />
        <button type="button" onClick={() => { setStep("login"); setError(null); }} className="min-h-11 font-extrabold text-muted">Back</button>
      </>
    );
  }

  if (step === "newPicture") {
    return (
      <>
        <h1 className="text-[30px] leading-tight font-extrabold">{name}, pick a secret picture</h1>
        <p className="font-semibold text-muted">Choose one you&apos;ll remember. Don&apos;t tell anyone!</p>
        <Pictures selected={picture} onPick={setPicture} />
        <Button disabled={!picture} onClick={() => setStep("newPin")}>Next</Button>
      </>
    );
  }

  return (
    <>
      <div className="flex items-center gap-3">
        {picture && <Picture name={picture} size={44} />}
        <h1 className="text-[28px] leading-tight font-extrabold">{step === "newPin" ? "Choose 4 numbers" : "Type the same 4 numbers again"}</h1>
      </div>
      <PinPad label={step === "newPin" ? "Your new numbers" : "Once more"} disabled={busy} wrong={!!error}
        onComplete={(pin) => {
          if (step === "newPin") { setFirstPin(pin); setError(null); return setStep("confirmPin"); }
          if (pin !== firstPin) { setError("Those didn't match. Choose your 4 numbers again."); return setStep("newPin"); }
          start(async () => done(await resetChildLogin(childId, parentPin, picture!, pin), () => setStep("gate")));
        }} />
      <ErrorBox message={error} />
    </>
  );
}
