// The "why" under a question is shown whether the child was right or wrong, so it must never open with
// a verdict. The AI is told this, but this catches any that slip through (and old questions already saved).
const VERDICT =
  /^\s*(?:(?:spot on|correct|that'?s (?:right|correct|it)|well done|good job|great(?: job| work)?|excellent|brilliant|awesome|nice(?: one| work)?|you got it|exactly|perfect|right|wonderful|fantastic|super|amazing|bingo|yes|yay|wow|not quite|oops|wrong|incorrect)(?:\s*[!.,:;]+|\s+[—–-]+)\s*)+/i;

export function cleanWhy(why: string): string {
  const s = why.replace(VERDICT, "").trim();
  if (!s) return why.trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
