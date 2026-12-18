import { Suspense, type ReactNode } from "react";
import { Screen } from "@/components/ui";

// The frame every login step sits in. Steps read cookies, so they render inside Suspense.
export function LoginShell({ children }: { children: ReactNode }) {
  return (
    <Screen>
      <span className="font-heading text-2xl font-extrabold text-brand">Catalyst</span>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Loading…</p>}>{children}</Suspense>
    </Screen>
  );
}

export type NextParams = Promise<{ next?: string }>;

// "+919876543210" → "+91 ••••• 43210"
export const maskPhone = (phone: string | null) => (phone ? `+91 ••••• ${phone.slice(-5)}` : "your phone");
