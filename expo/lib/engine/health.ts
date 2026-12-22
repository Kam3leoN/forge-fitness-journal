// What a watch or band wrote to Health Connect, turned into the app's own nights and weigh-ins.

export interface WatchStage {
  start: string;
  end: string;
  /** Health Connect stage: 1 awake, 2 sleeping, 3 out of bed, 4 light, 5 deep, 6 REM, 7 awake in bed. */
  stage: number;
}

export interface WatchSleep {
  start: string;
  end: string;
  stages?: WatchStage[];
}

export interface Night {
  /** Wake-up day, YYYY-MM-DD in the phone's time. */
  date: string;
  bedTime: string;
  wakeTime: string;
  totalMin: number;
  lightMin: number;
  deepMin: number;
  remMin: number;
  awakeMin: number;
}

const pad = (n: number) => String(n).padStart(2, "0");
const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const minutes = (a: string, b: string) => Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000));

/** One recorded sleep as a night; time awake is left out of the total when the watch gives stages. */
export function nightOf(sleep: WatchSleep): Night {
  const by = (kinds: number[]) => (sleep.stages ?? []).filter((s) => kinds.includes(s.stage)).reduce((sum, s) => sum + minutes(s.start, s.end), 0);
  const asleep = by([2, 4, 5, 6]);
  const end = new Date(sleep.end);
  return {
    date: key(end),
    bedTime: hhmm(new Date(sleep.start)),
    wakeTime: hhmm(end),
    totalMin: asleep > 0 ? asleep : minutes(sleep.start, sleep.end),
    lightMin: by([4]),
    deepMin: by([5]),
    remMin: by([6]),
    awakeMin: by([1, 3, 7]),
  };
}

/** One night per wake-up day: the longest sleep wins over naps. Newest first. */
export function nightsByDay(sleeps: WatchSleep[]): Night[] {
  const best = new Map<string, Night>();
  for (const sleep of sleeps) {
    const night = nightOf(sleep);
    if (night.totalMin < 60) continue;
    const known = best.get(night.date);
    if (!known || night.totalMin > known.totalMin) best.set(night.date, night);
  }
  return [...best.values()].sort((a, b) => b.date.localeCompare(a.date));
}

/** The nights the journal does not have yet: a night the user typed is never replaced. */
export function newNights(nights: Night[], existing: { date: string }[]): Night[] {
  const taken = new Set(existing.map((e) => e.date));
  return nights.filter((n) => !taken.has(n.date));
}

export interface WatchWeight {
  time: string;
  kg: number;
}

/** The last weigh-in of each day that has no weight in the journal yet. */
export function newWeights(weights: WatchWeight[], existing: { date: string; weightKg: number | null }[]): { date: string; weightKg: number }[] {
  const taken = new Set(existing.filter((e) => e.weightKg !== null).map((e) => e.date));
  const last = new Map<string, WatchWeight>();
  for (const w of weights) {
    if (!(w.kg > 0)) continue;
    const day = key(new Date(w.time));
    const known = last.get(day);
    if (!known || w.time > known.time) last.set(day, w);
  }
  return [...last.entries()].filter(([day]) => !taken.has(day)).map(([date, w]) => ({ date, weightKg: Math.round(w.kg * 10) / 10 })).sort((a, b) => b.date.localeCompare(a.date));
}
