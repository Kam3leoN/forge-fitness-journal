import type { BodyEntry } from "./db/types";

export type Measure = Exclude<keyof BodyEntry, "id" | "date">;

/** Les mensurations, de haut en bas du corps. */
export const MEASURES: { key: Measure; label: string }[] = [
  { key: "neckCm", label: "Cou" },
  { key: "chestCm", label: "Poitrine" },
  { key: "armCm", label: "Bras" },
  { key: "forearmCm", label: "Avant-bras" },
  { key: "wristCm", label: "Poignet" },
  { key: "waistCm", label: "Taille" },
  { key: "hipsCm", label: "Bassin" },
  { key: "thighCm", label: "Cuisse" },
  { key: "calfCm", label: "Mollet" },
];

/** Dernière valeur connue d'une mesure et celle d'avant. */
export function latest(entries: BodyEntry[], key: Measure): { value: number | null; previous: number | null } {
  const known = [...entries].sort((a, b) => b.date.localeCompare(a.date)).filter((e) => e[key] !== null && e[key] !== undefined);
  return { value: known[0]?.[key] ?? null, previous: known[1]?.[key] ?? null };
}
