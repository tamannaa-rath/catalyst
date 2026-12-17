"use client";

import { useState, useTransition } from "react";
import type { Quiz } from "@/lib/student";
import { answerQuestion, finishQuiz } from "../actions";

export type Result = { correct: boolean; answerIndex: number; why: string };

// Everything about taking a quiz EXCEPT how it looks: which question, what's picked, checking it on
// the server, moving on, finishing. The plain quiz screen uses it now; the game screen can reuse it.
export function useQuizRun(quiz: Quiz) {
  const total = quiz.questions.length;

  // Results the child already has (from earlier answers, e.g. after closing the app mid-quiz).
  const [results, setResults] = useState<Record<string, Result>>(() =>
    Object.fromEntries(
      quiz.questions
        .filter((q) => q.answered)
        .map((q) => [q.id, { correct: q.answered!.correct, answerIndex: q.answered!.answer_index, why: q.answered!.why }]),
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
      const r = await answerQuestion(quiz.id, question.id, chosen);
      if (!r.ok) return setError(r.error);
      setResults((prev) => ({ ...prev, [question.id]: { correct: r.correct, answerIndex: r.answerIndex, why: r.why } }));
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
    startFinish(() => finishQuiz(quiz.id)); // goes to the "Streak kept" screen
  }

  return { question, index, total, picked, result, isLast, score, done, error, checking, finishing, pick, check, next, finish };
}
