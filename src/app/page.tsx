import { Flame } from "@/components/Flame";
import { ButtonLink } from "@/components/ui";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-97.5 flex-col items-center justify-center gap-3 p-6 text-center">
      <Flame size={96} />
      <h1 className="font-heading text-5xl font-extrabold text-brand">Catalyst</h1>
      <p className="text-lg font-semibold text-muted">5 minutes a day. Keep your streak lit.</p>
      <ButtonLink href="/login" className="mt-4">Log in</ButtonLink>
      <ButtonLink href="/demo" tone="plain">Demo accounts + demo clock</ButtonLink>
    </main>
  );
}
