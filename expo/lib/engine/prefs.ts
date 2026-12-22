// The user's options, read from the settings table with a default for each.
import { ageOn, maxHrAt } from "./birth";
import { parseClock, formatClock } from "./time";
import { DEFAULT_SEED, isHex, type SchemeVariant, VARIANTS } from "./scheme";
import type { DistanceUnit, WeightUnit } from "./units";
import type { WeekStartPref } from "./week";

export type Lang = "en" | "fr";

export interface Prefs {
  name: string;
  lastName: string;
  /** "YYYY-MM-DD", or "" when not given. */
  birthDate: string;
  /** "HH:MM", or "" when not known. */
  birthTime: string;
  /** Full years, from the date of birth; null without one. */
  age: number | null;
  /** The program being followed, and the day of its rotation to do next. */
  program: string;
  programAt: number;
  langPref: "auto" | Lang;
  lang: Lang;
  weightUnit: WeightUnit;
  distanceUnit: DistanceUnit;
  weekStart: WeekStartPref;
  weeklyGoal: number;
  haptics: boolean;
  platesKg: number[];
  platesLb: number[];
  barKg: number;
  barLb: number;
  plateCalc: boolean;
  rpe: boolean;
  heartRate: boolean;
  /** Nights and weigh-ins from Health Connect join the journal when the app opens. */
  healthSync: boolean;
  maxHr: number;
  restTimer: boolean;
  restStep: number;
  keepAwake: boolean;
  suggestions: boolean;
  lock: boolean;
  lockBio: boolean;
  lockBoth: boolean;
  ai: boolean;
  /** The on-device model: an id from the list, or "custom" with its address. */
  aiModel: string;
  aiModelUrl: string;
  /** Every plate the gym has; `platesKg`/`platesLb` are the ones in use. */
  plateSetKg: number[];
  plateSetLb: number[];
  themeMode: "system" | "light" | "dark";
  themeSeed: string;
  themeVariant: SchemeVariant;
  themeContrast: number;
}

export const ALL_PLATES = { kg: [25, 20, 15, 10, 5, 2.5, 1.25, 0.5], lb: [45, 35, 25, 10, 5, 2.5] } as const;

const region = (locale: string) => /[-_]([A-Za-z]{2})\b/.exec(locale)?.[1]?.toUpperCase() ?? "";

export function readPrefs(settings: { id: string; value: string }[], locale: string, now: Date = new Date()): Prefs {
  const map = new Map(settings.map((s) => [s.id, s.value]));
  const flag = (id: string, fallback: boolean) => (map.has(id) ? map.get(id) === "1" : fallback);
  const number = (id: string, fallback: number, min: number, max: number) => {
    const n = Number(map.get(id));
    return map.get(id) && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  };
  const list = (id: string, fallback: readonly number[]) => {
    const raw = map.get(id);
    if (raw === undefined) return [...fallback];
    return raw.split(",").map(Number).filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => b - a);
  };
  const langPref = map.get("lang") === "en" || map.get("lang") === "fr" ? (map.get("lang") as Lang) : "auto";
  const us = region(locale) === "US";
  const union = (a: readonly number[], b: readonly number[]) => [...new Set([...a, ...b])].sort((x, y) => y - x);
  const platesKg = list("platesKg", [25, 20, 15, 10, 5, 2.5, 1.25]);
  const platesLb = list("platesLb", ALL_PLATES.lb);
  const mode = map.get("themeMode");
  const contrast = Number(map.get("themeContrast"));
  const birth = map.get("birthDate") ?? "";
  const age = ageOn(birth, now);
  const birthMinutes = parseClock(map.get("birthTime") ?? "");
  return {
    name: (map.get("name") ?? "").trim(),
    lastName: (map.get("lastName") ?? "").trim(),
    birthDate: age === null ? "" : birth,
    birthTime: birthMinutes === null ? "" : formatClock(birthMinutes),
    age,
    program: map.get("program") ?? "",
    programAt: Math.round(number("programAt", 0, 0, 30)),
    langPref,
    lang: langPref === "auto" ? (locale.toLowerCase().startsWith("fr") ? "fr" : "en") : langPref,
    weightUnit: map.get("weightUnit") === "lb" || map.get("weightUnit") === "kg" ? (map.get("weightUnit") as WeightUnit) : us ? "lb" : "kg",
    distanceUnit: map.get("distanceUnit") === "mi" || map.get("distanceUnit") === "km" ? (map.get("distanceUnit") as DistanceUnit) : us || region(locale) === "GB" ? "mi" : "km",
    weekStart: map.get("weekStart") === "mon" || map.get("weekStart") === "sun" ? (map.get("weekStart") as WeekStartPref) : "auto",
    weeklyGoal: Math.round(number("weeklyGoal", 3, 1, 14)),
    haptics: flag("haptics", true),
    platesKg,
    platesLb,
    plateSetKg: union(list("plateSetKg", ALL_PLATES.kg), platesKg),
    plateSetLb: union(list("plateSetLb", ALL_PLATES.lb), platesLb),
    barKg: number("barKg", 20, 0, 100),
    barLb: number("barLb", 45, 0, 220),
    plateCalc: flag("plateCalc", true),
    rpe: flag("rpe", false),
    heartRate: flag("heartRate", false),
    healthSync: flag("healthSync", false),
    maxHr: Math.round(number("maxHr", age === null ? 190 : Math.min(240, Math.max(100, maxHrAt(age))), 100, 240)),
    restTimer: flag("restTimer", true),
    restStep: Math.round(number("restStep", 15, 5, 120)),
    keepAwake: flag("keepAwake", false),
    suggestions: flag("suggestions", true),
    lock: flag("lock", false),
    lockBio: flag("lockBio", false),
    lockBoth: flag("lockBoth", false),
    ai: flag("ai", false),
    aiModel: map.get("aiModel") || "e2b",
    aiModelUrl: map.get("aiModelUrl") ?? "",
    themeMode: mode === "light" || mode === "dark" ? mode : "system",
    themeSeed: isHex(map.get("themeSeed") ?? "") ? (map.get("themeSeed") as string).trim().toLowerCase() : DEFAULT_SEED,
    themeVariant: VARIANTS.find((v) => v === map.get("themeVariant")) ?? "featness",
    themeContrast: contrast === 0.5 || contrast === 1 ? contrast : 0,
  };
}
