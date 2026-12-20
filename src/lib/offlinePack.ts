import "server-only";
import { createCipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { getOrBuildQuiz, loadQuiz, type QuizQuestion } from "@/lib/student";
import type { Person } from "@/lib/session";

// A quiz the child can take with no signal. It never contains a readable right answer:
//   h:   fingerprint of the right option, sha256(n + ":" + index). The phone tests the option the child
//        picked against it, so it only learns the answer once they've chosen.
//   why: the explanation, locked (AES-GCM) with a key made from the right answer, so it only opens
//        once the right answer is known.
// Someone determined could work it out with developer tools. Nothing is visible in the page.
export type Lock = { n: string; h: string; iv: string; why: string };
export type PackQuestion = Pick<QuizQuestion, "id" | "stem" | "options" | "kind" | "topic"> & {
  lock: Lock;
  answered: QuizQuestion["answered"]; // already answered online: the phone just shows the result
};
export type Pack = {
  v: 1;
  childId: string;
  childName: string;
  quizId: string;
  quizDate: string;
  savedAt: string;
  token: string; // proves answers sent back later are for this child's quiz
  questions: PackQuestion[];
};

const sha256 = (s: string) => createHash("sha256").update(s).digest();
const secret = () => sha256(`catalyst-offline:${process.env.SUPABASE_SECRET_KEY ?? ""}`);

export function packToken(childId: string, quizId: string) {
  return createHmac("sha256", secret()).update(`${childId}.${quizId}`).digest("base64url");
}

export function tokenOk(childId: string, quizId: string, token: string) {
  const want = Buffer.from(packToken(childId, quizId));
  const got = Buffer.from(String(token));
  return want.length === got.length && timingSafeEqual(want, got);
}

function lock(answerIndex: number, why: string): Lock {
  const n = randomBytes(16).toString("base64url");
  const key = sha256(`${n}:${answerIndex}`);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(why, "utf8"), cipher.final(), cipher.getAuthTag()]); // WebCrypto wants the tag last
  return { n, h: sha256(`${n}:${answerIndex}`).toString("hex"), iv: iv.toString("base64"), why: body.toString("base64") };
}

// Today's quiz for this child, ready to take offline. Makes the quiz if Start hasn't been tapped yet.
export async function buildPack(child: Person, today: string, answerOf: (id: string) => Promise<{ answer_index: number; why: string } | null>): Promise<Pack | null> {
  const quizId = await getOrBuildQuiz(child, today);
  if (!quizId) return null;
  const quiz = await loadQuiz(child.id, quizId);
  if (!quiz || quiz.questions.length === 0) return null;

  const questions: PackQuestion[] = [];
  for (const q of quiz.questions) {
    const a = await answerOf(q.id);
    if (!a) continue;
    questions.push({ id: q.id, stem: q.stem, options: q.options, kind: q.kind, topic: q.topic, answered: q.answered, lock: lock(a.answer_index, a.why) });
  }
  return {
    v: 1,
    childId: child.id,
    childName: child.name,
    quizId: quiz.id,
    quizDate: quiz.quiz_date,
    savedAt: new Date().toISOString(),
    token: packToken(child.id, quiz.id),
    questions,
  };
}
