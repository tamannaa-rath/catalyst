import { Suspense } from "react";
import { Flame } from "@/components/Flame";
import { ButtonLink, Card, Screen } from "@/components/ui";
import { requireRole, type Role } from "@/lib/demo";

// Placeholder for screens not built yet. Still checks the role, so the demo picker routing can be tested.
export function ComingSoon({ role, phase }: { role: Role; phase: string }) {
  return (
    <Screen className="justify-center">
      <Suspense fallback={null}>
        <Body role={role} phase={phase} />
      </Suspense>
    </Screen>
  );
}

async function Body({ role, phase }: { role: Role; phase: string }) {
  const me = await requireRole(role);
  return (
    <Card className="items-center text-center">
      <Flame size={56} lit={false} />
      <h1 className="text-2xl font-extrabold">Hi {me.name}!</h1>
      <p className="font-semibold text-muted">These screens arrive in {phase}.</p>
      <ButtonLink href="/demo" tone="plain">Switch person</ButtonLink>
    </Card>
  );
}
