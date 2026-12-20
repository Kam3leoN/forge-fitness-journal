// Minuteur de repos adaptatif.

export interface RestInput {
  /** Répétitions de la série qui vient d'être faite. */
  reps: number;
  /** Rang de la série dans l'exercice, à partir de 1. */
  setNumber: number;
  /** Repos de base réglé sur l'exercice, en secondes ; sinon déduit des répétitions. */
  baseSec?: number;
  /** Sommeil de la nuit précédente, en heures. */
  sleepHours?: number;
  /** La série est restée sous l'objectif de répétitions. */
  missedTarget?: boolean;
}

export const REST_MIN = 45;
export const REST_MAX = 300;

/** Repos de base selon l'intensité : peu de répétitions = charge lourde = repos long. */
export function baseRest(reps: number): number {
  if (reps <= 5) return 180;
  if (reps <= 8) return 150;
  if (reps <= 12) return 90;
  return 60;
}

export function adaptiveRest(input: RestInput): number {
  let rest = input.baseSec && input.baseSec > 0 ? input.baseSec : baseRest(input.reps);
  // La fatigue s'accumule : +15 s par série à partir de la quatrième.
  if (input.setNumber > 3) rest += 15 * (input.setNumber - 3);
  if (input.missedTarget) rest += 30;
  if (input.sleepHours !== undefined && input.sleepHours < 6) rest *= 1.2;
  const rounded = Math.round(rest / 5) * 5;
  return Math.min(REST_MAX, Math.max(REST_MIN, rounded));
}
