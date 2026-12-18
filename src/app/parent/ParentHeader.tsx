import Link from "next/link";

// Top bar on parent screens: brand on the left, the parent's initial (account + log out) on the right.
export function ParentHeader({ name }: { name: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="font-heading text-2xl font-extrabold text-brand">Catalyst</span>
      <Link href="/account" title={`${name} · account`}
        className="flex size-11 items-center justify-center rounded-full bg-marigold-soft font-heading text-lg font-extrabold text-ink no-underline">
        {name.charAt(0)}
      </Link>
    </div>
  );
}
