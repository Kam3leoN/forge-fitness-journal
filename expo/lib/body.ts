import type { BodyEntry } from "./db/types";

export type Measure = Exclude<keyof BodyEntry, "id" | "date">;

/** Les mensurations, de haut en bas du corps. */
export const MEASURES: { key: Exclude<Measure, "weightKg"> }[] = [
  { key: "neckCm" },
  { key: "chestCm" },
  { key: "armCm" },
  { key: "forearmCm" },
  { key: "wristCm" },
  { key: "waistCm" },
  { key: "hipsCm" },
  { key: "thighCm" },
  { key: "calfCm" },
];

/** Dernière valeur connue d'une mesure et celle d'avant. */
export function latest(entries: BodyEntry[], key: Measure): { value: number | null; previous: number | null } {
  const known = [...entries].sort((a, b) => b.date.localeCompare(a.date)).filter((e) => e[key] !== null && e[key] !== undefined);
  return { value: known[0]?.[key] ?? null, previous: known[1]?.[key] ?? null };
}
