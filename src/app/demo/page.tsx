import { Suspense } from "react";
import { Flame } from "@/components/Flame";
import { Card, Screen } from "@/components/ui";
import { Button } from "@/components/ui";
import { db, getToday } from "@/lib/db";
import { shortDate } from "@/lib/days";
import { chooseWho, nextDay } from "./actions";

// TEMPORARY: lets you jump in as any demo person until real logins exist (Phase 4).
export default function DemoPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return (
    <Screen>
      <header className="flex items-center gap-3">
        <Flame size={44} />
        <div>
          <h1 className="text-3xl leading-none font-extrabold text-brand">Who are you?</h1>
          <p className="text-sm font-semibold text-muted">Demo only. Real logins come later.</p>
        </div>
      </header>
      <Suspense fallback={<p className="font-semibold text-muted">Loading people…</p>}>
        <Clock />
        <People searchParams={searchParams} />
      </Suspense>
    </Screen>
  );
}

// The demo clock: everything in Catalyst uses this date as "today".
async function Clock() {
  const today = await getToday();
  return (
    <div className="flex items-center gap-3 rounded-[22px] bg-marigold-wash p-4 shadow-[0_4px_0_var(--color-marigold-soft)]">
      <div className="flex-1">
        <p className="text-[12px] font-extrabold tracking-wide text-muted">DEMO CLOCK</p>
        <p className="font-heading text-2xl leading-tight font-extrabold">{shortDate(today)}</p>
      </div>
      <form action={nextDay} className="shrink-0">
        <Button type="submit" tone="marigold" className="min-h-12 px-4 text-lg whitespace-nowrap">Next day →</Button>
      </form>
    </div>
  );
}

type Row = { id: string; role: string; name: string; parent_id: string | null; classes: { name: string } | null };

async function People({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = (await searchParams).next ?? "";
  const { data, error } = await db
    .from("people")
    .select("id, role, name, parent_id, classes:class_id (name)")
    .order("name")
    .returns<Row[]>();
  if (error) return <p className="font-bold text-oops-ink">Could not load people: {error.message}</p>;

  const teachers = data.filter((p) => p.role === "teacher");
  const parents = data.filter((p) => p.role === "parent");
  // Only children with a parent in the demo; the 31 classmates are there to fill 7B.
  const children = data.filter((p) => p.role === "child" && p.parent_id);

  return (
    <>
      <Group title="Teachers" people={teachers} next={next} />
      <Group title="Parents" people={parents} next={next} />
      <Group title="Children" people={children} next={next} />
    </>
  );
}

function Group({ title, people, next }: { title: string; people: Row[]; next: string }) {
  return (
    <Card>
      <h2 className="text-xl font-extrabold">{title}</h2>
      {people.map((p) => (
        <form key={p.id} action={chooseWho}>
          <input type="hidden" name="personId" value={p.id} />
          <input type="hidden" name="next" value={next} />
          <button
            type="submit"
            className="flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 border-line bg-white px-4 text-left active:bg-bg"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft font-heading text-lg font-extrabold">
              {p.name.replace(/^(Ms|Mr|Mrs)\.\s*/, "").charAt(0)}
            </span>
            <span className="flex flex-col">
              <span className="text-lg font-extrabold">{p.name}</span>
              {p.classes && <span className="text-[13px] font-semibold text-muted">Class {p.classes.name}</span>}
            </span>
          </button>
        </form>
      ))}
    </Card>
  );
}
