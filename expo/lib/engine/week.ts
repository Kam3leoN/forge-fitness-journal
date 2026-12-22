// The training week: where it starts and what falls in it.
export type WeekStartPref = "auto" | "mon" | "sun";

const SUNDAY_REGIONS = ["US", "CA", "MX", "BR", "JP", "KR", "IL", "IN", "PH", "ZA", "CO", "PE"];

/** 0 = Sunday, 1 = Monday. "auto" follows the region of the phone's locale. */
export function firstWeekday(pref: WeekStartPref, locale: string): 0 | 1 {
  if (pref === "mon") return 1;
  if (pref === "sun") return 0;
  const region = /[-_]([A-Za-z]{2})\b/.exec(locale)?.[1]?.toUpperCase();
  return region && SUNDAY_REGIONS.includes(region) ? 0 : 1;
}

export function startOfWeek(now: Date, first: 0 | 1): Date {
  const back = (now.getDay() - first + 7) % 7;
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - back);
}

/** The seven days of the week that contains `now`. */
export function weekDays(now: Date, first: 0 | 1): Date[] {
  const start = startOfWeek(now, first);
  return Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

/** How many of these moments fall in the week that contains `now`. */
export function countInWeek(starts: Date[], now: Date, first: 0 | 1): number {
  const from = startOfWeek(now, first).getTime();
  const to = from + 7 * 86400000;
  return starts.filter((d) => d.getTime() >= from && d.getTime() < to).length;
}
