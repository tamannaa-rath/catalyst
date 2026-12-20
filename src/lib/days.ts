// Date helpers. Dates are "YYYY-MM-DD" strings (school days), handled in UTC so time zones never shift them.

const toDate = (day: string) => new Date(`${day}T00:00:00Z`);
const toDay = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(day: string, n: number): string {
  const d = toDate(day);
  d.setUTCDate(d.getUTCDate() + n);
  return toDay(d);
}

// The next Monday–Friday after `day`.
export function nextSchoolDay(day: string): string {
  let next = addDays(day, 1);
  while ([0, 6].includes(toDate(next).getUTCDay())) next = addDays(next, 1);
  return next;
}

// Monday of the week containing `day`.
export function mondayOf(day: string): string {
  return addDays(day, -((toDate(day).getUTCDay() + 6) % 7));
}

// "Thu 17 Dec"
export function shortDate(day: string): string {
  return toDate(day).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

// Whole days from a to b ("2026-12-18" → "2026-12-21" is 3). Negative if b is earlier.
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}
