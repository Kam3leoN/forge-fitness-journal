// Sommeil et créneaux habituels.

/** "23:15" → minutes depuis minuit, ou null si le texte n'est pas une heure. */
export function parseClock(text: string): number | null {
  const m = /^\s*(\d{1,2})\s*[:hH.]\s*(\d{0,2})\s*$/.exec(text);
  if (!m) return null;
  const h = Number(m[1]);
  const min = m[2] === "" ? 0 : Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

export function formatClock(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** Temps de sommeil total en minutes ; le lever peut être le lendemain du coucher. */
export function sleepDuration(bedTime: string, wakeTime: string): number {
  const bed = parseClock(bedTime);
  const wake = parseClock(wakeTime);
  if (bed === null || wake === null) return 0;
  return (wake - bed + 1440) % 1440;
}

export function formatDuration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
}

export interface Slot {
  /** 0 = dimanche … 6 = samedi. */
  weekday: number;
  /** Minutes depuis minuit, arrondies au quart d'heure. */
  minutes: number;
  count: number;
}

/** Créneaux où l'on va le plus souvent à la salle, du plus fréquent au moins fréquent. */
export function usualSlots(starts: Date[], limit = 4): Slot[] {
  const map = new Map<string, Slot>();
  for (const d of starts) {
    const minutes = (Math.round((d.getHours() * 60 + d.getMinutes()) / 15) * 15) % 1440;
    const key = `${d.getDay()}-${minutes}`;
    const slot = map.get(key) ?? { weekday: d.getDay(), minutes, count: 0 };
    slot.count += 1;
    map.set(key, slot);
  }
  return [...map.values()]
    .sort((a, b) => b.count - a.count || a.weekday - b.weekday || a.minutes - b.minutes)
    .slice(0, limit);
}

/** Prochaine date correspondant à un créneau, strictement après `now`. */
export function nextOccurrence(slot: Pick<Slot, "weekday" | "minutes">, now: Date): Date {
  const d = new Date(now);
  d.setHours(Math.floor(slot.minutes / 60), slot.minutes % 60, 0, 0);
  let add = (slot.weekday - now.getDay() + 7) % 7;
  if (add === 0 && d.getTime() <= now.getTime()) add = 7;
  d.setDate(d.getDate() + add);
  return d;
}

/** Le créneau habituel le plus proche dans le futur, ou null sans historique. */
export function suggestNextSession(starts: Date[], now: Date): Date | null {
  const slots = usualSlots(starts);
  if (slots.length === 0) return null;
  return slots.map((s) => nextOccurrence(s, now)).sort((a, b) => a.getTime() - b.getTime())[0];
}
