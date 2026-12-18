"use client";

import { useState, useTransition } from "react";
import type { Quiz } from "@/lib/student";
import { answerQuestion, finishQuiz } from "../actions";

// chosen: the answer that counts (the screen colours this one, not just whatever was tapped last).
export type Result = { correct: boolean; chosen: number; answerIndex: number; why: string; already?: boolean };

const OFFLINE = "Couldn't reach Catalyst. Check your internet and tap again.";

// Everything about taking a quiz EXCEPT how it looks: which question, what's picked, checking it on
// the server, moving on, finishing. The plain quiz screen uses it now; the game screen can reuse it.
export function useQuizRun(quiz: Quiz) {
  const total = quiz.questions.length;

  // Results the child already has (from earlier answers, e.g. after closing the app mid-quiz).
  const [results, setResults] = useState<Record<string, Result>>(() =>
    Object.fromEntries(
      quiz.questions
        .filter((q) => q.answered)
        .map((q) => [q.id, { correct: q.answered!.correct, chosen: q.answered!.chosen, answerIndex: q.answered!.answer_index, why: q.answered!.why }]),
    ),
  );

  // Start at the first question not answered yet (or the last one, if all are answered).
  const firstOpen = quiz.questions.findIndex((q) => !q.answered);
  const [index, setIndex] = useState(firstOpen === -1 ? total - 1 : firstOpen);
  const [picked, setPicked] = useState<number | null>(() =>
    firstOpen === -1 ? (quiz.questions[total - 1]?.answered?.chosen ?? null) : null,
  );
  const [error, setError] = useState<string | null>(null);
  const [checking, startCheck] = useTransition();
  const [finishing, startFinish] = useTransition();

  const question = quiz.questions[index];
  const result = question ? results[question.id] ?? null : null;
  const isLast = index === total - 1;
  const score = Object.values(results).filter((r) => r.correct).length;
  const done = Object.keys(results).length;

  function pick(option: number) {
    if (!result && !checking) {
      setPicked(option);
      setError(null);
    }
  }

  function check() {
    if (picked === null || result || checking) return;
    const chosen = picked;
    startCheck(async () => {
      // A dropped connection shouldn't crash the quiz: say so, and let them tap Check again.
      const r = await answerQuestion(quiz.id, question.id, chosen).catch(() => ({ ok: false as const, error: OFFLINE }));
      if (!r.ok) return setError(r.error);
      setPicked(r.chosen);
      setResults((prev) => ({
        ...prev,
        [question.id]: { correct: r.correct, chosen: r.chosen, answerIndex: r.answerIndex, why: r.why, already: r.already },
      }));
    });
  }

  function next() {
    if (!result || isLast) return;
    setIndex(index + 1);
    setPicked(null);
    setError(null);
  }

  function finish() {
    if (!result || !isLast) return;
    setError(null);
    startFinish(async () => {
      try {
        await finishQuiz(quiz.id); // goes to the "Streak kept" screen
      } catch {
        setError(OFFLINE); // their answers are already saved; finishing again is safe
      }
    });
  }

  return { question, index, total, picked, result, isLast, score, done, error, checking, finishing, pick, check, next, finish };
}
