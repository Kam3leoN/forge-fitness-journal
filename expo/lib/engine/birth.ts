// The date of birth and what follows from it.

const two = (n: number) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" for a real day that is not in the future and not before 1900; null otherwise. */
export function birthDate(day: number | null, month: number | null, year: number | null, now: Date): string | null {
  if (!day || !month || !year || ![day, month, year].every(Number.isInteger)) return null;
  if (year < 1900) return null;
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  if (date.getTime() > now.getTime()) return null;
  return `${year}-${two(month)}-${two(day)}`;
}

/** Day, month and year of a stored date of birth; nulls when it is missing or unreadable. */
export function birthParts(text: string): { day: number | null; month: number | null; year: number | null } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  return match ? { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) } : { day: null, month: null, year: null };
}

/** Full years lived on `now`; null without a readable date of birth. */
export function ageOn(birth: string, now: Date): number | null {
  const { day, month, year } = birthParts(birth);
  if (!day || !month || !year) return null;
  const before = now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day);
  const age = now.getFullYear() - year - (before ? 1 : 0);
  return age >= 0 && age <= 130 ? age : null;
}

/** The usual estimate of the highest heart rate at an age. */
export const maxHrAt = (age: number) => 220 - age;
