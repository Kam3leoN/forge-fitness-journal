// The user's options, read from the settings table with a default for each.
import type { Provider, ProviderKind } from "./scan";
import { PROVIDER_DEFAULTS } from "./scan";
import type { DistanceUnit, WeightUnit } from "./units";
import type { WeekStartPref } from "./week";

export type Lang = "en" | "fr";

export interface Prefs {
  name: string;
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
  maxHr: number;
  restTimer: boolean;
  restStep: number;
  keepAwake: boolean;
  suggestions: boolean;
  lock: boolean;
  lockBio: boolean;
  lockBoth: boolean;
  ai: boolean;
  provider: Provider;
}

export const ALL_PLATES = { kg: [25, 20, 15, 10, 5, 2.5, 1.25, 0.5], lb: [45, 35, 25, 10, 5, 2.5] } as const;

const region = (locale: string) => /[-_]([A-Za-z]{2})\b/.exec(locale)?.[1]?.toUpperCase() ?? "";

export function readPrefs(settings: { id: string; value: string }[], locale: string): Prefs {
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
  let provider: Provider = { kind: "openai", ...PROVIDER_DEFAULTS.openai };
  try {
    const raw = JSON.parse(map.get("aiProvider") ?? "") as Partial<Provider>;
    const kind = (["openai", "anthropic", "gemini", "compatible"] as ProviderKind[]).find((k) => k === raw.kind);
    if (kind) provider = { kind, baseUrl: raw.baseUrl || PROVIDER_DEFAULTS[kind].baseUrl, model: raw.model ?? PROVIDER_DEFAULTS[kind].model };
  } catch {
    // No provider chosen yet.
  }
  return {
    name: (map.get("name") ?? "").trim(),
    langPref,
    lang: langPref === "auto" ? (locale.toLowerCase().startsWith("fr") ? "fr" : "en") : langPref,
    weightUnit: map.get("weightUnit") === "lb" || map.get("weightUnit") === "kg" ? (map.get("weightUnit") as WeightUnit) : us ? "lb" : "kg",
    distanceUnit: map.get("distanceUnit") === "mi" || map.get("distanceUnit") === "km" ? (map.get("distanceUnit") as DistanceUnit) : us || region(locale) === "GB" ? "mi" : "km",
    weekStart: map.get("weekStart") === "mon" || map.get("weekStart") === "sun" ? (map.get("weekStart") as WeekStartPref) : "auto",
    weeklyGoal: Math.round(number("weeklyGoal", 3, 1, 14)),
    haptics: flag("haptics", true),
    platesKg: list("platesKg", [25, 20, 15, 10, 5, 2.5, 1.25]),
    platesLb: list("platesLb", ALL_PLATES.lb),
    barKg: number("barKg", 20, 0, 100),
    barLb: number("barLb", 45, 0, 220),
    plateCalc: flag("plateCalc", true),
    rpe: flag("rpe", false),
    heartRate: flag("heartRate", false),
    maxHr: Math.round(number("maxHr", 190, 100, 240)),
    restTimer: flag("restTimer", true),
    restStep: Math.round(number("restStep", 15, 5, 120)),
    keepAwake: flag("keepAwake", false),
    suggestions: flag("suggestions", true),
    lock: flag("lock", false),
    lockBio: flag("lockBio", false),
    lockBoth: flag("lockBoth", false),
    ai: flag("ai", false),
    provider,
  };
}
