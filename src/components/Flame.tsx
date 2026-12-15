type Props = { size?: number; lit?: boolean; className?: string };

export function Flame({ size = 32, lit = true, className }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <path
        d="M16 2c1.6 4.6 6.2 7.2 8.6 11.6 3 5.6.6 14.9-8.6 15.4S4.4 22.4 7.4 16.2c1.2 2.6 3 3.4 4.3 3.1C10.6 13 13.4 8.1 16 2z"
        fill={lit ? "#FF6B1A" : "#DAD6F0"}
      />
      {lit && (
        <path
          d="M16 13.6c1 2.8 4.7 4.6 4.7 8.6a4.7 4.7 0 0 1-9.4.2c0-2.5 1.6-3.6 2.5-4.8.6 1 1.4 1.4 2 1.3-.6-1.9-.6-3.3.2-5.3z"
          fill="#FFD25A"
        />
      )}
    </svg>
  );
}