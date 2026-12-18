"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Flame } from "@/components/Flame";
import { Picture, pictureLabel } from "@/components/Picture";
import { NewSecret } from "@/components/SecretPicker";
import { Button } from "@/components/ui";
import type { Picture as PictureName } from "@/lib/pictures";
import { activateChild, finishHandover } from "../actions";

type Kid = { id: string; name: string };

// P4 · "Pass the phone to Riya" → P5 · Riya picks picture + PIN → P6 · "Nice, Riya! Pass to Arjun".
export function Handover({ queue, reset }: { queue: Kid[]; reset: boolean }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [step, setStep] = useState<"intro" | "pick" | "done">("intro");
  const [saved, setSaved] = useState<PictureName | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const kid = queue[i];
  const next = queue[i + 1];
  const stepLabel = reset ? "New picture + PIN" : queue.length > 1 ? `Child ${i + 1} of ${queue.length}` : `Set up ${kid.name}`;
  // The last child who held the phone (if any). Leaving after that logs them in; see finishHandover.
  const [lastHolder, setLastHolder] = useState<string | null>(null);
  const leave = (go: "quiz" | "parent") => {
    if (!lastHolder) return router.push("/parent");
    start(async () => {
      const r = await finishHandover(lastHolder, go);
      router.push(r.ok ? r.next ?? "/parent" : "/parent");
    });
  };
  const goNext = () => (next ? (setI(i + 1), setStep("intro"), setSaved(null), setError(null)) : leave("parent"));

  if (step === "intro") {
    return (
      <>
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => leave("parent")} className="flex min-h-11 items-center font-extrabold text-muted">{queue.length > 1 && !reset ? "Later" : "Cancel"}</button>
          <span className="rounded-full bg-brand-soft px-3 py-1 text-[13px] font-extrabold text-brand">{stepLabel}</span>
        </div>
        <div className="mt-6 flex flex-col items-center gap-3 text-center">
          <span className="flex size-24 items-center justify-center rounded-full bg-brand-soft font-heading text-5xl font-extrabold">{kid.name.charAt(0)}</span>
          <h1 className="text-[34px] leading-tight font-extrabold">Pass the phone to {kid.name}</h1>
          <p className="font-semibold text-muted">
            {reset
              ? `${kid.name} will choose a new secret picture and 4 numbers. Streaks and progress stay.`
              : `${kid.name} will pick a secret picture and 4 numbers to log in. You don't need to watch.`}
          </p>
        </div>
        <div className="mt-auto flex flex-col gap-3">
          <Button onClick={() => setStep("pick")}>I&apos;m {kid.name}, let&apos;s go!</Button>
          {!reset && <Button tone="plain" onClick={goNext}>Skip, set up later</Button>}
        </div>
      </>
    );
  }

  if (step === "pick") {
    return (
      <NewSecret key={kid.id} name={kid.name} busy={busy} error={error}
        onDone={(picture, pin) => start(async () => {
          const r = await activateChild(kid.id, picture, pin);
          if (r.ok) { setSaved(picture); setLastHolder(kid.id); setStep("done"); }
          else setError(r.error);
        })} />
    );
  }

  return (
    <>
      <div className="mt-6 flex flex-col items-center gap-3 text-center">
        <Flame size={72} />
        <h1 className="text-[34px] leading-tight font-extrabold">{reset ? `New login saved, ${kid.name}!` : `Nice, ${kid.name}!`}</h1>
        {saved && (
          <p className="font-bold text-muted">
            Remember your{" "}
            <span className="inline-flex items-center gap-1 align-middle font-extrabold text-ink">
              <Picture name={saved} size={24} /> {pictureLabel(saved)}
            </span>{" "}
            and your 4 numbers.
          </p>
        )}
      </div>
      <div className="mt-auto flex flex-col gap-3">
        {next ? (
          <Button onClick={goNext}>Pass the phone to {next.name}</Button>
        ) : (
          <>
            <Button tone="go" disabled={busy} onClick={() => leave("quiz")}>Start today&apos;s quiz</Button>
            <Button tone="plain" disabled={busy} onClick={() => leave("parent")}>Give the phone back</Button>
          </>
        )}
      </div>
    </>
  );
}
