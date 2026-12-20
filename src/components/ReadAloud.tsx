"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

// Does this phone's browser have a built-in voice? (Checked in the browser only: the server can't know.)
const noop = () => () => {};
const useCanSpeak = () => useSyncExternalStore(noop, () => "speechSynthesis" in window, () => false);

// Prefer an Indian English voice, then any English one. The phone's own voices work without signal on most phones.
function pickVoice(): SpeechSynthesisVoice | undefined {
  const voices = speechSynthesis.getVoices();
  return voices.find((v) => v.lang === "en-IN") ?? voices.find((v) => v.lang.startsWith("en-")) ?? voices.find((v) => v.lang.startsWith("en"));
}

// 🔊 Reads text aloud, for children still learning to read. Tap again to stop. Stops when the screen moves on.
export function ReadAloud({ text, label = "Read aloud", small = false }: { text: string; label?: string; small?: boolean }) {
  const canSpeak = useCanSpeak();
  const [speaking, setSpeaking] = useState(false);

  // A new question (or leaving the quiz) stops any reading.
  useEffect(() => () => speechSynthesis?.cancel(), [text]);

  if (!canSpeak) return null;

  function toggle() {
    speechSynthesis.cancel();
    if (speaking) return setSpeaking(false);
    const u = new SpeechSynthesisUtterance(text);
    const voice = pickVoice();
    if (voice) u.voice = voice;
    u.lang = voice?.lang ?? "en-IN";
    u.rate = 0.9; // a little slower, for young readers
    u.onend = u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    speechSynthesis.speak(u);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={speaking}
      className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-white px-3 font-extrabold text-brand shadow-[0_3px_0_var(--color-line)] active:translate-y-0.5 active:shadow-none ${small ? "text-sm" : "text-[15px]"}`}
    >
      <span aria-hidden="true">{speaking ? "⏹" : "🔊"}</span>
      {speaking ? "Stop" : label}
    </button>
  );
}
