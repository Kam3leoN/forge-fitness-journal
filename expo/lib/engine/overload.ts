// Surcharge progressive : double progression (répétitions d'abord, charge ensuite).
import type { SetInput } from "./pr";

export interface OverloadRule {
  repMin: number;
  repMax: number;
  /** Plus petit saut de charge possible sur cet exercice, en kg. */
  incrementKg: number;
}

export interface OverloadTarget {
  weightKg: number;
  reps: number;
  reason: "debut" | "charge" | "reps" | "allegement";
}

function roundTo(value: number, step: number): number {
  if (step <= 0) return value;
  return Math.round(Math.round(value / step) * step * 100) / 100;
}

/**
 * Objectif de la prochaine séance à partir des séries de la dernière.
 * - toutes les séries à la charge de travail atteignent repMax → charge + incrément, retour à repMin ;
 * - une série sous repMin → charge allégée de 5 % ;
 * - sans charge à ajouter (poids du corps) → une répétition de plus ;
 * - sinon même charge, une répétition de plus que la série la plus faible.
 */
export function nextOverload(lastSets: SetInput[], rule: OverloadRule): OverloadTarget | null {
  const valid = lastSets.filter((s) => s.reps > 0 && s.weightKg >= 0);
  if (valid.length === 0) return null;
  const top = Math.max(...valid.map((s) => s.weightKg));
  const work = valid.filter((s) => s.weightKg === top);
  const lowest = Math.min(...work.map((s) => s.reps));
  // Without a load to add (bodyweight, bands), progress is one more repetition.
  if (top === 0 || rule.incrementKg <= 0) return { weightKg: top, reps: lowest + 1, reason: "reps" };
  if (lowest >= rule.repMax) {
    return { weightKg: roundTo(top + rule.incrementKg, rule.incrementKg), reps: rule.repMin, reason: "charge" };
  }
  if (lowest < rule.repMin) {
    const lighter = Math.min(roundTo(top * 0.95, rule.incrementKg), top - rule.incrementKg);
    return { weightKg: Math.max(rule.incrementKg, lighter), reps: rule.repMin, reason: "allegement" };
  }
  return { weightKg: top, reps: Math.min(rule.repMax, lowest + 1), reason: "reps" };
}
