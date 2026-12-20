"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Flame } from "@/components/Flame";
import { QuizView } from "@/app/student/quiz/QuizScreen";
import { shortDate } from "@/lib/days";
import { listSaved, type Saved, syncNow, waitingToSend } from "@/lib/offlineStore";
import { useOfflineRun } from "./useOfflineRun";

// Re-read the phone's saved quizzes whenever they change (here or in another tab).
function subscribe(cb: () => void) {
  window.addEventListener("catalyst-offline", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("catalyst-offline", cb);
    window.removeEventListener("storage", cb);
  };
}
let cache: { raw: string | null; list: Saved[] } = { raw: null, list: [] };
function snapshot(): Saved[] {
  const raw = localStorage.getItem("catalyst:offline");
  if (raw !== cache.raw) cache = { raw, list: listSaved() };
  return cache.list;
}
const EMPTY: Saved[] = [];

function useOnline() {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener("online", cb);
      window.addEventListener("offline", cb);
      return () => {
        window.removeEventListener("online", cb);
        window.removeEventListener("offline", cb);
      };
    },
    () => navigator.onLine,
    () => true,
  );
}

export function OfflineApp() {
  const saved = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  const online = useOnline();
  const [playing, setPlaying] = useState<string | null>(null);
  const [finished, setFinished] = useState<string | null>(null);

  // Opened from "Keep playing without signal": go straight into that quiz.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("quiz");
    if (id) queueMicrotask(() => setPlaying(id));
  }, []);

  // Back online: send anything waiting.
  useEffect(() => {
    if (online) void syncNow();
  }, [online]);

  const current = saved.find((s) => s.pack.quizId === playing);
  const done = saved.find((s) => s.pack.quizId === finished);
  const back = useCallback(() => {
    setPlaying(null);
    setFinished(null);
    history.replaceState(null, "", "/offline");
  }, []);

  if (done) return <Finished saved={done} online={online} onBack={back} />;
  if (current) return <Play key={current.pack.quizId} saved={current} onFinished={() => setFinished(current.pack.quizId)} />;

  return (
    <>
      <div className="flex flex-col items-center gap-2 pt-4 text-center">
        <Flame size={64} lit={false} />
        <h1 className="text-[30px] leading-tight font-extrabold">{online ? "Saved quizzes" : "No signal right now"}</h1>
        <p className="font-semibold text-muted">
          {online ? "These quizzes are saved on this phone." : "That's okay. Quizzes saved on this phone still work."}
        </p>
      </div>

      {saved.length === 0 ? (
        <p className="rounded-[22px] bg-white p-4 text-center font-semibold shadow-[0_4px_0_var(--color-line)]">
          Nothing saved yet. Open Catalyst once with signal, log in as the child, and today&apos;s quiz saves itself for later.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {saved.map((s) => {
            const answered = s.pack.questions.filter((q) => q.answered || s.local[q.id]).length;
            const total = s.pack.questions.length;
            const complete = s.finished || (s.pack.questions.length > 0 && answered === total && s.pack.questions.every((q) => q.answered));
            return (
              <li key={s.pack.quizId}>
                <button
                  type="button"
                  onClick={() => setPlaying(s.pack.quizId)}
                  className="flex w-full items-center gap-3 rounded-[22px] bg-white p-4 text-left shadow-[0_4px_0_var(--color-line)]"
                >
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-soft font-heading text-2xl font-extrabold">
                    {s.pack.childName.charAt(0)}
                  </span>
                  <span className="flex flex-1 flex-col">
                    <span className="text-lg font-extrabold">{s.pack.childName}&apos;s quiz</span>
                    <span className="text-sm font-semibold text-muted">
                      {shortDate(s.pack.quizDate)} · {complete ? "Done" : `${answered} of ${total} answered`}
                    </span>
                    {waitingToSend(s) && <span className="text-[13px] font-bold text-[#6E4A00]">Waiting to send when there&apos;s signal</span>}
                  </span>
                  <span aria-hidden="true" className="text-2xl font-extrabold text-muted">›</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {online && (
        <a href="/student" className="text-center font-extrabold text-brand">
          Back to Catalyst
        </a>
      )}
    </>
  );
}

function Play({ saved, onFinished }: { saved: Saved; onFinished: () => void }) {
  const run = useOfflineRun(saved, onFinished);
  return <QuizView run={run} closeHref="/offline" offline />;
}

function Finished({ saved, online, onBack }: { saved: Saved; online: boolean; onBack: () => void }) {
  const waiting = waitingToSend(saved);
  return (
    <div className="flex flex-col items-center gap-3 pt-8 text-center">
      <Flame size={96} />
      <h1 className="text-[32px] leading-tight font-extrabold">Well done, {saved.pack.childName}!</h1>
      <p className="text-lg font-semibold">
        {waiting
          ? "Your answers are saved on this phone. They'll be sent, and your streak lit, as soon as there's signal."
          : "Your answers are sent and your streak is lit."}
      </p>
      {waiting && !online && <p className="font-bold text-muted">📴 No signal yet. Nothing to do: just open Catalyst later.</p>}
      <button type="button" onClick={onBack} className="mt-2 min-h-12 w-full rounded-2xl bg-brand font-heading text-xl font-extrabold text-white shadow-[0_4px_0_var(--color-brand-dark)]">
        Done
      </button>
    </div>
  );
}
