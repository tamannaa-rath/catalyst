import Link from "next/link";

// Bottom tabs on the parent's screens (P7 This week · P8 Children).
export function ParentTabs({ active, hi }: { active: "week" | "children"; hi?: boolean }) {
  const tab = (key: "week" | "children", href: string, label: string) => (
    <Link href={href} aria-current={active === key ? "page" : undefined}
      className={`flex min-h-12 flex-1 items-center justify-center rounded-2xl font-extrabold no-underline ${active === key ? "bg-brand text-white" : "text-muted"}`}>
      {label}
    </Link>
  );
  return (
    <nav className="sticky bottom-3 mt-auto flex gap-2 rounded-[22px] bg-white p-2 shadow-[0_4px_0_var(--color-line)]">
      {tab("week", hi ? "/parent?lang=hi" : "/parent", hi ? "यह हफ़्ता" : "This week")}
      {tab("children", "/parent/children", hi ? "बच्चे" : "Children")}
    </nav>
  );
}
