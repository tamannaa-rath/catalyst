"use client";

// Last resort, if even the main layout fails. Plain HTML: the app's styles may not have loaded.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "4rem 1.5rem", color: "#1D1A3A" }}>
        <h1 style={{ color: "#4B3FD6" }}>Something went wrong</h1>
        <p>It&apos;s not you. Try again in a moment.</p>
        <button onClick={reset} style={{ padding: "0.75rem 1.5rem", borderRadius: 16, border: 0, background: "#4B3FD6", color: "white", fontWeight: 700 }}>
          Try again
        </button>
      </body>
    </html>
  );
}
