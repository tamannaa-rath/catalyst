import { Flame } from "@/components/Flame";
import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-97.5 flex-col items-center justify-center gap-3 p-6 text-center">
      <Flame size={72} />
      <h1 className="text-3xl font-extrabold text-brand">We couldn&apos;t find that page</h1>
      <p className="font-semibold text-muted">The link may be old, or typed with a mistake.</p>
      <ButtonLink href="/" className="mt-3">Go to the start</ButtonLink>
    </main>
  );
}
