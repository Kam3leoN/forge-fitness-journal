const nf = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

/** 1 250,5 */
export const num = (n: number) => nf.format(n).replace(/\u202f/g, " ");

/** Lit « 62,5 », « 62.5 kg » ou « 1 250 » ; null si ce n'est pas un nombre. */
export function parseNum(text: string): number | null {
  const clean = text.replace(/\s/g, "").replace(",", ".").replace(/[^\d.\-]/g, "");
  if (clean === "" || clean === "-" || clean === ".") return null;
  const n = Number(clean);
  return Number.isFinite(n) ? n : null;
}

const DAYS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
const DAYS_LONG = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

export const weekdayShort = (i: number) => DAYS[i];
export const weekdayLong = (i: number) => DAYS_LONG[i];
export const clock = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

/** « aujourd'hui », « hier », sinon « lun. 14 déc. ». */
export function dayLabel(d: Date, now = new Date()): string {
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const diff = Math.round((a - b) / 86400000);
  if (diff === 0) return "aujourd'hui";
  if (diff === -1) return "hier";
  if (diff === 1) return "demain";
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** Une date « AAAA-MM-JJ » lue comme un jour local. */
export function fromDayKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

const MONTHS_LONG = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

/** « décembre 2026 » */
export const monthLabel = (d: Date) => `${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;

/** 34 → « 34 min », 64 → « 1 h 04 ». */
export function minutesLabel(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
}

/** 3 377,5 kg → « 3,4 t ». */
export const tonnes = (kg: number) => `${num(Math.round(kg / 100) / 10)} t`;
