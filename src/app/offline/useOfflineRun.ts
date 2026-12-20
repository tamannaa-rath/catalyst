"use client";

import { useState, useTransition } from "react";
import type { QuizRun, Result } from "@/app/student/quiz/useQuizRun";
import { finishLocal, type Saved, saveLocalAnswer, syncNow, unlock } from "@/lib/offlineStore";

// The same quiz as online, but every answer is checked on the phone and kept there until it can be sent.
export function useOfflineRun(saved: Saved, onFinished: () => void): QuizRun {
  const { pack } = saved;
  const total = pack.questions.length;

  // What this child already has: answered online before the signal dropped, or earlier on this phone.
  const [results, setResults] = useState<Record<string, Result>>(() => {
    const r: Record<string, Result> = {};
    for (const q of pack.questions) {
      if (q.answered) r[q.id] = { correct: q.answered.correct, chosen: q.answered.chosen, answerIndex: q.answered.answer_index, why: q.answered.why };
      else if (saved.local[q.id]) r[q.id] = saved.local[q.id];
    }
    return r;
  });

  const firstOpen = pack.questions.findIndex((q) => !results[q.id]);
  const [index, setIndex] = useState(firstOpen === -1 ? total - 1 : firstOpen);
  const [picked, setPicked] = useState<number | null>(() => (firstOpen === -1 ? results[pack.questions[total - 1]?.id]?.chosen ?? null : null));
  const [error, setError] = useState<string | null>(null);
  const [checking, startCheck] = useTransition();
  const [finishing, startFinish] = useTransition();

  const question = pack.questions[index];
  const result = question ? results[question.id] ?? null : null;
  const isLast = index === total - 1;

  function check() {
    if (picked === null || result || checking || !question) return;
    const chosen = picked;
    startCheck(async () => {
      try {
        const r = { ...(await unlock(question.lock, chosen, question.options.length)), chosen };
        saveLocalAnswer(pack.quizId, question.id, r);
        setResults((prev) => ({ ...prev, [question.id]: r }));
        void syncNow(); // if there's signal after all, send it straight away
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't check that answer.");
      }
    });
  }

  return {
    question,
    index,
    total,
    picked,
    result,
    isLast,
    score: Object.values(results).filter((r) => r.correct).length,
    done: Object.keys(results).length,
    error,
    checking,
    finishing,
    pick(option) {
      if (!result && !checking) {
        setPicked(option);
        setError(null);
      }
    },
    check,
    next() {
      if (!result || isLast) return;
      setIndex(index + 1);
      setPicked(null);
      setError(null);
    },
    finish() {
      if (!result || !isLast) return;
      startFinish(async () => {
        finishLocal(pack.quizId);
        await syncNow();
        onFinished();
      });
    },
  };
}
