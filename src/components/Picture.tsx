import type { Picture as PictureName } from "@/lib/pictures";

// The six secret pictures a child taps before their PIN (S2, P5). Drawn to match the wireframes.
const LABELS: Record<PictureName, string> = {
  star: "Star",
  kite: "Kite",
  fish: "Fish",
  sun: "Sun",
  leaf: "Leaf",
  ball: "Ball",
};

function Shape({ name }: { name: PictureName }) {
  switch (name) {
    case "star":
      return (
        <path
          d="M16 3l3.9 8 8.6 1.2-6.3 6 1.6 8.6L16 22.7l-7.8 4.1 1.6-8.6-6.3-6 8.6-1.2z"
          fill="#FFD25A" stroke="#D98A00" strokeWidth="1.6" strokeLinejoin="round"
        />
      );
    case "kite":
      return (
        <>
          <path d="M16 3l9 10-9 12-9-12z" fill="#FF7A6B" />
          <path d="M16 3v22M7 13h18" stroke="#9A2F22" strokeWidth="1.4" />
          <path d="M16 25c-1 2 1 3 0 5" stroke="#5E5A7A" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </>
      );
    case "fish":
      return (
        <>
          <path d="M4 16c4-6 11-8 18-4l6-4v16l-6-4c-7 4-14 2-18-4z" fill="#6C9EFF" />
          <circle cx="10" cy="15" r="1.6" fill="#1D1A3A" />
        </>
      );
    case "sun":
      return (
        <>
          <circle cx="16" cy="16" r="7" fill="#FFB020" />
          <path
            d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M6.8 25.2l2.8-2.8M22.4 9.6l2.8-2.8"
            stroke="#FF8A1F" strokeWidth="2.4" strokeLinecap="round"
          />
        </>
      );
    case "leaf":
      return (
        <>
          <path d="M6 26C6 13 14 6 27 5c-1 13-8 21-21 21z" fill="#22B07D" />
          <path d="M6 26L20 12" stroke="#0E5A3E" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case "ball":
      return (
        <>
          <circle cx="16" cy="16" r="11" fill="#B7B0FF" />
          <path d="M5 16h22M16 5c-5 6-5 16 0 22M16 5c5 6 5 16 0 22" stroke="#4B3FD6" strokeWidth="1.8" fill="none" />
        </>
      );
  }
}

export function Picture({ name, size = 30, label = false }: { name: PictureName; size?: number; label?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" role={label ? "img" : undefined} aria-hidden={label ? undefined : true} aria-label={label ? LABELS[name] : undefined}>
      <Shape name={name} />
    </svg>
  );
}

export const pictureLabel = (name: PictureName) => LABELS[name];