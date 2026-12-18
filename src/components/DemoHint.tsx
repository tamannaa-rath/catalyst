// The small "Demo" note shown where a demo password, code or PIN is typed.
export function DemoHint({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <p className="rounded-2xl bg-marigold-wash px-3 py-2 text-sm font-bold">
      <span className="mr-1.5 rounded-md bg-marigold px-1.5 py-0.5 text-[11px] font-extrabold tracking-wide">DEMO</span>
      {text.replace(/^Demo:?\s*/i, "")}
    </p>
  );
}
