"use client";

import { useActionState, useState } from "react";
import { DemoHint } from "@/components/DemoHint";
import { Button } from "@/components/ui";
import { submitCode, submitNewPassword, submitPassword, submitPhone, type LoginState } from "./actions";

const input =
  "min-h-14 w-full rounded-2xl border-2 border-line bg-white px-4 text-lg font-extrabold text-ink focus:border-brand focus:outline-none";

function FormError({ state }: { state: LoginState }) {
  return state.error ? <p role="alert" className="rounded-2xl bg-oops-bg p-3 font-bold text-oops-ink">{state.error}</p> : null;
}

/* ---------- 1 · Phone ---------- */

const DEMO = [
  { who: "Ms. Rao · teacher", phone: "99887 76655"},
  { who: "Mr. Khan · new teacher", phone: "91234 56789"},
  { who: "Neha · parent", phone: "98765 43210"},
];

export function PhoneForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(submitPhone, {});
  const [phone, setPhone] = useState("");
  return (
    <>
      <form action={action} className="flex flex-col gap-3">
        <input type="hidden" name="next" value={next} />
        <label className="flex flex-col gap-2 text-sm font-extrabold text-muted">
          PHONE NUMBER
          <div className="flex items-center gap-2">
            <span className="flex min-h-14 items-center rounded-2xl bg-white px-3 text-lg font-extrabold text-muted shadow-[0_3px_0_var(--color-line)]">+91</span>
            <input name="phone" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel-national"
              placeholder="98765 43210" required className={input} />
          </div>
        </label>
        {state.unknown && (
          <p role="alert" className="rounded-2xl bg-marigold-wash p-3 font-bold">
            This number isn&apos;t linked to a school yet. Ask your school admin to add you.
          </p>
        )}
        <FormError state={state} />
        <Button type="submit" disabled={pending || phone.replace(/\D/g, "").length < 10}>{pending ? "Checking…" : "Continue"}</Button>
      </form>

        <div className="flex flex-col gap-2 rounded-[22px] bg-marigold-wash p-4 shadow-[0_4px_0_var(--color-marigold-soft)]">
        <p className="text-[12px] font-extrabold tracking-wide text-muted">DEMO ACCOUNTS · TAP TO FILL</p>
        {DEMO.map((d) => (
          <button key={d.phone} type="button" onClick={() => setPhone(d.phone)}
            className="flex min-h-12 flex-col items-start rounded-xl bg-white px-3 py-2 text-left shadow-[0_3px_0_var(--color-marigold-soft)] active:translate-y-0.5">
            <span className="font-extrabold">{d.who}</span>
            <span className="text-[13px] font-bold text-muted">+91 {d.phone}</span>
          </button>
        ))}
        <p className="text-[13px] font-semibold text-muted">Each next screen shows the demo password, code or PIN it needs.</p>
      </div>
    </>
  );
}

/* ---------- 2 · Code ---------- */

export function CodeForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(submitCode, {});
  const [code, setCode] = useState("");
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      <label className="flex flex-col gap-2 text-sm font-extrabold text-muted">
        6-DIGIT CODE
        <input name="code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          inputMode="numeric" autoComplete="one-time-code" placeholder="••••••" required
          className={`${input} text-center text-2xl tracking-[0.5em]`} />
      </label>
      <FormError state={state} />
      <Button type="submit" disabled={pending || code.length !== 6}>{pending ? "Checking…" : "Continue"}</Button>
    </form>
  );
}

/* ---------- T2b · Password ---------- */

export function PasswordForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(submitPassword, {});
  const [show, setShow] = useState(false);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      <label className="flex flex-col gap-2 text-sm font-extrabold text-muted">
        PASSWORD
        <div className="relative">
          <input name="password" type={show ? "text" : "password"} autoComplete="current-password" required className={`${input} pr-20`} />
          <button type="button" onClick={() => setShow(!show)} className="absolute top-1/2 right-2 min-h-11 -translate-y-1/2 rounded-xl px-3 font-extrabold text-brand">
            {show ? "Hide" : "Show"}
          </button>
        </div>
      </label>
      <FormError state={state} />
      <Button type="submit" disabled={pending}>{pending ? "Checking…" : "Log in"}</Button>
    </form>
  );
}

/* ---------- T2a · New password ---------- */

export function NewPasswordForm({ next, demoHint }: { next: string; demoHint: string | null }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(submitNewPassword, {});
  const [pw1, setPw1] = useState("");
  const [pw2, setPw2] = useState("");
  const rules = [
    { ok: pw1.length >= 8, label: "At least 8 characters" },
    { ok: /[a-z]/i.test(pw1) && /\d/.test(pw1), label: "Has a letter and a number" },
    { ok: pw1.length > 0 && pw1 === pw2, label: "Both boxes match" },
  ];
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      <label className="flex flex-col gap-2 text-sm font-extrabold text-muted">
        NEW PASSWORD
        <input name="pw1" type="password" autoComplete="new-password" value={pw1} onChange={(e) => setPw1(e.target.value)} required className={input} />
      </label>
      <label className="flex flex-col gap-2 text-sm font-extrabold text-muted">
        TYPE IT AGAIN
        <input name="pw2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} required className={input} />
      </label>
      <ul className="flex flex-col gap-1.5">
        {rules.map((r) => (
          <li key={r.label} className={`flex items-center gap-2 text-sm font-bold ${r.ok ? "text-go-dark" : "text-muted"}`}>
            <span aria-hidden="true" className={`flex size-5 items-center justify-center rounded-full text-[12px] text-white ${r.ok ? "bg-go" : "bg-unlit"}`}>✓</span>
            {r.label}
          </li>
        ))}
      </ul>
      <DemoHint text={demoHint} />
      <FormError state={state} />
      <Button type="submit" disabled={pending || !rules.every((r) => r.ok)}>{pending ? "Saving…" : "Save password"}</Button>
    </form>
  );
}
