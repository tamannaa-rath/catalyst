// On-phone storage for quizzes saved to play without signal (browser side only).
// Each saved quiz: the pack from the server, the answers given on this phone, and what's been sent back.
import type { Lock, Pack } from "@/lib/offlinePack";

export type LocalResult = { correct: boolean; chosen: number; answerIndex: number; why: string };
export type Saved = {
  pack: Pack;
  local: Record<string, LocalResult>; // answered on this phone, by question id
  sent: Record<string, true>; // answers the server already has
  finished: boolean; // finished on this phone
  finishSent: boolean;
};

const KEY = "catalyst:offline";
const KEEP_DAYS = 4;

function read(): Record<string, Saved> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}
function write(all: Record<string, Saved>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage full or blocked: offline play just isn't available */
  }
  window.dispatchEvent(new Event("catalyst-offline"));
}
const unsent = (s: Saved) => Object.keys(s.local).some((id) => !s.sent[id]) || (s.finished && !s.finishSent);

export function listSaved(): Saved[] {
  return Object.values(read()).sort((a, b) => b.pack.savedAt.localeCompare(a.pack.savedAt));
}
export function getSaved(quizId: string): Saved | null {
  return read()[quizId] ?? null;
}

// Keep the newest quiz per child (plus any older one with answers still to send), for a few days.
export function savePack(pack: Pack) {
  const all = read();
  const old = all[pack.quizId];
  all[pack.quizId] = old ? { ...old, pack } : { pack, local: {}, sent: {}, finished: false, finishSent: false };
  for (const [id, s] of Object.entries(all)) {
    const stale = Date.now() - Date.parse(s.pack.savedAt) > KEEP_DAYS * 86_400_000;
    const replaced = s.pack.childId === pack.childId && id !== pack.quizId;
    if ((stale || replaced) && !unsent(s)) delete all[id];
  }
  write(all);
}

export function saveLocalAnswer(quizId: string, questionId: string, r: LocalResult, sent = false) {
  const all = read();
  const s = all[quizId];
  if (!s || s.local[questionId]) return;
  s.local[questionId] = r;
  if (sent) s.sent[questionId] = true;
  write(all);
}

export function finishLocal(quizId: string, sent = false) {
  const all = read();
  const s = all[quizId];
  if (!s) return;
  s.finished = true;
  if (sent) s.finishSent = true;
  write(all);
}

/* ---------- Checking an answer with no signal ---------- */

const enc = new TextEncoder();
async function digest(text: string) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}
const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

// Only after the child has picked: is it right, which one was right, and the explanation.
export async function unlock(lock: Lock, chosen: number, optionCount: number): Promise<Omit<LocalResult, "chosen">> {
  let answerIndex = -1;
  for (let i = 0; i < optionCount; i++) {
    if (hex(await digest(`${lock.n}:${i}`)) === lock.h) answerIndex = i;
  }
  if (answerIndex === -1) throw new Error("This saved quiz is damaged. Open Catalyst with signal to get a fresh copy.");
  const key = await crypto.subtle.importKey("raw", await digest(`${lock.n}:${answerIndex}`), "AES-GCM", false, ["decrypt"]);
  const why = new TextDecoder().decode(
    await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(lock.iv) }, key, fromB64(lock.why)),
  );
  return { correct: chosen === answerIndex, answerIndex, why };
}

/* ---------- Sending answers back ---------- */

let syncing: Promise<number> | null = null;

// Sends every answer the server doesn't have yet. Returns how many quizzes were sent. Safe to call often.
export function syncNow(): Promise<number> {
  if (syncing) return syncing;
  syncing = (async () => {
    const todo = listSaved().filter(unsent);
    if (todo.length === 0 || !navigator.onLine) return 0;
    const res = await fetch("/api/offline/sync", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        quizzes: todo.map((s) => ({
          childId: s.pack.childId,
          quizId: s.pack.quizId,
          token: s.pack.token,
          answers: Object.entries(s.local).map(([questionId, r]) => ({ questionId, chosen: r.chosen })),
          finished: s.finished,
        })),
      }),
    });
    if (!res.ok) return 0;
    const { results } = (await res.json()) as { results: { quizId: string; status: string; finished?: boolean }[] };
    const all = read();
    let sent = 0;
    for (const r of results) {
      const s = all[r.quizId];
      if (!s) continue;
      if (r.status === "saved") {
        for (const id of Object.keys(s.local)) s.sent[id] = true;
        if (s.finished && r.finished) s.finishSent = true;
        sent++;
      } else {
        delete all[r.quizId]; // too late, or not valid any more: nothing more can be done with it
      }
    }
    write(all);
    return sent;
  })()
    .catch(() => 0)
    .finally(() => {
      syncing = null;
    });
  return syncing;
}

export const waitingToSend = (s: Saved) => unsent(s);
