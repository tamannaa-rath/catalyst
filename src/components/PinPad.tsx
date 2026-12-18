"use client";

import { useState } from "react";
import { PinDots } from "@/components/ui";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];

// A big 4-number keypad like the wireframes. Calls onComplete when 4 numbers are in, then clears itself.
export function PinPad({ onComplete, disabled, wrong, label = "Your 4 numbers" }: {
  onComplete: (pin: string) => void;
  disabled?: boolean;
  wrong?: boolean;
  label?: string;
}) {
  const [pin, setPin] = useState("");

  function press(k: string) {
    // Once 4 numbers are in they've been sent: ignore taps until the pad clears, so a quick extra tap
    // can't send the same PIN twice (and use up a try).
    if (disabled || pin.length === 4) return;
    if (k === "⌫") return setPin(pin.slice(0, -1));
    const next = (pin + k).slice(0, 4);
    setPin(next);
    if (next.length === 4) {
      onComplete(next);
      setTimeout(() => setPin(""), 250);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-center font-extrabold text-muted">{label}</p>
      <PinDots filled={pin.length} wrong={wrong && pin.length === 0} />
      <div className="grid grid-cols-3 gap-3">
        {KEYS.map((k, i) =>
          k === "" ? (
            <span key={i} />
          ) : (
            <button
              key={i}
              type="button"
              disabled={disabled}
              onClick={() => press(k)}
              aria-label={k === "⌫" ? "Delete" : k}
              className="min-h-16 rounded-2xl bg-white font-heading text-3xl font-extrabold shadow-[0_4px_0_var(--color-line)] active:translate-y-1 active:shadow-none disabled:opacity-50"
            >
              {k}
            </button>
          ),
        )}
      </div>
    </div>
  );
}
