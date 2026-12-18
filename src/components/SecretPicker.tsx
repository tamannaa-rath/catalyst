"use client";

import { useState } from "react";
import { Picture, pictureLabel } from "@/components/Picture";
import { PinPad } from "@/components/PinPad";
import { Button } from "@/components/ui";
import { PICTURES, type Picture as PictureName } from "@/lib/pictures";

// The six secret pictures as big buttons.
export function Pictures({ onPick, selected }: { onPick: (p: PictureName) => void; selected: PictureName | null }) {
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

export function ErrorBox({ message }: { message: string | null }) {
  return message ? <p role="alert" className="rounded-2xl bg-oops-bg p-3 text-center font-bold text-oops-ink">{message}</p> : null;
}

// A child chooses a new secret picture, then 4 numbers, then types them again.
// Used when a child is set up for the first time (P5) and after "Forgot?" (S2b).
export function NewSecret({ name, busy, error, onDone }: {
  name: string;
  busy?: boolean;
  error?: string | null;
  onDone: (picture: PictureName, pin: string) => void;
}) {
  const [step, setStep] = useState<"picture" | "pin" | "again">("picture");
  const [picture, setPicture] = useState<PictureName | null>(null);
  const [first, setFirst] = useState("");
  const [mismatch, setMismatch] = useState(false);

  if (step === "picture") {
    return (
      <>
        <h1 className="text-[30px] leading-tight font-extrabold">{name}, pick a secret picture</h1>
        <p className="font-semibold text-muted">Choose one you&apos;ll remember. Don&apos;t tell anyone!</p>
        <Pictures selected={picture} onPick={setPicture} />
        <Button disabled={!picture} onClick={() => setStep("pin")}>Next</Button>
      </>
    );
  }
  return (
    <>
      <div className="flex items-center gap-3">
        {picture && <Picture name={picture} size={44} />}
        <h1 className="text-[28px] leading-tight font-extrabold">{step === "pin" ? "Choose 4 numbers" : "Type the same 4 numbers again"}</h1>
      </div>
      <PinPad label={step === "pin" ? "Your new numbers" : "Once more"} disabled={busy} wrong={mismatch || !!error}
        onComplete={(pin) => {
          if (step === "pin") { setFirst(pin); setMismatch(false); return setStep("again"); }
          if (pin !== first) { setMismatch(true); return setStep("pin"); }
          onDone(picture!, pin);
        }} />
      <ErrorBox message={mismatch ? "Those didn't match. Choose your 4 numbers again." : error ?? null} />
      <button type="button" onClick={() => { setStep("picture"); setMismatch(false); }} className="min-h-11 font-extrabold text-muted">Change picture</button>
    </>
  );
}
