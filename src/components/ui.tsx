import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

// Small helper so optional classes can be passed without "undefined" ending up in the string.
const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

/* ---------- Screen: the 390px phone-width column every page sits in ---------- */

export function Screen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <main className={cx("mx-auto flex min-h-dvh w-full max-w-[390px] flex-col gap-5 px-5 py-6", className)}>
      {children}
    </main>
  );
}

/* ---------- Buttons: chunky 3D, the shadow "pushes in" when pressed ---------- */

const BUTTON_TONES = {
  brand: "bg-brand text-white shadow-[0_5px_0_var(--color-brand-dark)]",
  marigold: "bg-marigold text-ink shadow-[0_5px_0_var(--color-marigold-dark)]",
  go: "bg-go text-white shadow-[0_5px_0_var(--color-go-dark)]",
  plain: "bg-white text-brand shadow-[0_4px_0_var(--color-line)] border-2 border-line",
} as const;
type Tone = keyof typeof BUTTON_TONES;

const buttonClass = (tone: Tone, className?: string) =>
  cx(
    "inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl px-5",
    "font-heading text-xl font-extrabold no-underline select-none",
    "transition-[transform,box-shadow] duration-75 active:translate-y-[5px] active:shadow-none",
    "disabled:pointer-events-none disabled:opacity-50",
    "focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-brand-light",
    BUTTON_TONES[tone],
    className,
  );

export function Button({ tone = "brand", className, ...props }: ComponentProps<"button"> & { tone?: Tone }) {
  return <button type="button" className={buttonClass(tone, className)} {...props} />;
}

export function ButtonLink({ tone = "brand", className, ...props }: ComponentProps<typeof Link> & { tone?: Tone }) {
  return <Link className={buttonClass(tone, className)} {...props} />;
}

/* ---------- Card: white, rounded, soft bottom edge ---------- */

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx("flex flex-col gap-3 rounded-[22px] bg-white p-4 shadow-[0_4px_0_var(--color-line)]", className)}>
      {children}
    </div>
  );
}

/* ---------- Chip: small rounded label or filter button ---------- */

const CHIP_TONES = {
  brand: "bg-brand-soft text-ink",
  marigold: "bg-marigold-soft text-ink",
  mint: "bg-mint-soft text-ink",
  oops: "bg-oops-bg text-oops-ink",
} as const;

export function Chip({
  tone = "brand",
  selected,
  className,
  ...props
}: ComponentProps<"button"> & { tone?: keyof typeof CHIP_TONES; selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cx(
        "inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[13px] font-extrabold",
        selected ? "bg-brand text-white" : CHIP_TONES[tone],
        className,
      )}
      {...props}
    />
  );
}

/* ---------- Text field: label above, big tappable box ---------- */

export function Field({ label, hint, className, ...props }: ComponentProps<"input"> & { label: string; hint?: string }) {
  return (
    <label className="flex flex-col gap-2 text-sm font-extrabold text-muted">
      {label}
      <input
        className={cx(
          "min-h-14 rounded-2xl border-2 border-line bg-white px-4 text-lg font-extrabold text-ink",
          "focus:border-brand focus:outline-none",
          className,
        )}
        {...props}
      />
      {hint && <span className="text-[13px] font-semibold">{hint}</span>}
    </label>
  );
}

/* ---------- PIN dots: shows how many digits have been typed ---------- */

export function PinDots({ filled, length = 4, wrong }: { filled: number; length?: number; wrong?: boolean }) {
  return (
    <div className="flex justify-center gap-4" aria-label={`${filled} of ${length} digits entered`}>
      {Array.from({ length }, (_, i) => (
        <span
          key={i}
          className={cx(
            "size-[18px] rounded-full border-[3px]",
            wrong ? "border-oops-ink bg-oops-bg" : i < filled ? "border-brand bg-brand" : "border-brand-light bg-white",
          )}
        />
      ))}
    </div>
  );
}