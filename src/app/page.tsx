import { Flame } from "@/components/Flame";

export default function Home() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <Flame size={96} />
      <h1 className="font-heading text-5xl font-extrabold text-brand">Catalyst</h1>
      <p className="text-lg font-semibold text-muted">5 minutes a day. Keep your streak lit.</p>
    </main>
  );
}