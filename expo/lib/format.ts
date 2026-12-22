// Numbers, weights and dates as the user reads them: in their language and their units.
import { fromKg, fromKm, toKg } from "./engine/units";
import { t } from "./i18n";
import { locale } from "./locale";

const formats = {
  en: new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }),
  fr: new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }),
};

/** 1,250.5 or 1 250,5 */
export const num = (n: number) => formats[locale.lang].format(n).replace(/\u202f/g, " ");

const fine = {
  en: new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }),
  fr: new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }),
};

/** Two decimals, for plates and typed values: 1.25 stays 1.25 instead of rounding to 1.3. */
export const numFine = (n: number) => fine[locale.lang].format(n).replace(/\u202f/g, " ");

/** Reads "62,5", "62.5 kg" or "1 250"; null when it is not a number. */
export function parseNum(text: string): number | null {
  const grouped = locale.lang === "en" ? text.replace(/,(?=\d{3}\b)/g, "") : text;
  const clean = grouped.replace(/\s/g, "").replace(",", ".").replace(/[^\d.\-]/g, "");
  if (clean === "" || clean === "-" || clean === ".") return null;
  const n = Number(clean);
  return Number.isFinite(n) ? n : null;
}

/** "kg" or "lb". */
export const wUnit = () => locale.weightUnit;
/** A stored weight as a number in the user's unit. */
export const wNum = (kg: number) => num(fromKg(kg, locale.weightUnit));
/** A stored weight with its unit: "62.5 kg". */
export const weight = (kg: number) => `${wNum(kg)} ${locale.weightUnit}`;
/** A typed weight back to kilograms. */
export const typedKg = (value: number) => toKg(value, locale.weightUnit);
export const dUnit = () => locale.distanceUnit;
export const distance = (km: number) => `${num(fromKm(km, locale.distanceUnit))} ${locale.distanceUnit}`;

/** A large total in few characters: 3,377.5 kg → "3.4 t", in pounds → "7.4k lb". */
export function bigWeight(kg: number): string {
  if (locale.weightUnit === "kg") return `${num(Math.round(kg / 100) / 10)} t`;
  return `${num(Math.round(fromKg(kg, "lb") / 100) / 10)}k lb`;
}

const NAMES = {
  en: {
    days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    daysLong: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    monthsLong: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  },
  fr: {
    days: ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."],
    daysLong: ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"],
    months: ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."],
    monthsLong: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
  },
};

export const weekdayShort = (i: number) => NAMES[locale.lang].days[i];
export const weekdayLong = (i: number) => NAMES[locale.lang].daysLong[i];
export const clock = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

export function isToday(d: Date, now = new Date()): boolean {
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
}

/** "today", "yesterday", otherwise "Mon, Dec 14" or "lun. 14 déc.". */
export function dayLabel(d: Date, now = new Date()): string {
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const diff = Math.round((a - b) / 86400000);
  if (diff === 0) return t("date.today");
  if (diff === -1) return t("date.yesterday");
  if (diff === 1) return t("date.tomorrow");
  const names = NAMES[locale.lang];
  return locale.lang === "fr" ? `${names.days[d.getDay()]} ${d.getDate()} ${names.months[d.getMonth()]}` : `${names.days[d.getDay()]}, ${names.months[d.getMonth()]} ${d.getDate()}`;
}

/** A "YYYY-MM-DD" date read as a local day. */
export function fromDayKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** "December 2026" */
export const monthLabel = (d: Date) => `${NAMES[locale.lang].monthsLong[d.getMonth()]} ${d.getFullYear()}`;

/** 34 → "34 min", 64 → "1 h 04". */
export function minutesLabel(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
}

/** 95 → "1:35". */
export const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")}`;
