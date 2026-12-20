import type { Metadata } from "next";
import { OfflineApp } from "./OfflineApp";

export const metadata: Metadata = { title: "Play without signal" };

// Quizzes saved on this phone, playable with no signal. A static page: the phone keeps a copy of it
// (see public/sw.js) and opens it whenever Catalyst can't be reached.
export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-97.5 flex-col gap-5 px-5 py-6">
      <OfflineApp />
    </main>
  );
}
