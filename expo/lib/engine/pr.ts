// Moteur de records : fonctions pures, sans dépendance au rendu.

export interface SetInput {
  reps: number;
  weightKg: number;
}

export interface SessionInput {
  /** Durée de travail en minutes pour cet ensemble de séries. */
  durationMin: number;
  sets: SetInput[];
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** 1RM estimé (formule d'Epley). Une seule répétition donne la charge elle-même. */
export function estimate1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return weightKg;
  return round1(weightKg * (1 + reps / 30));
}

export function setTonnage(set: SetInput): number {
  if (set.reps <= 0 || set.weightKg <= 0) return 0;
  return set.reps * set.weightKg;
}

/** Tonnage soulevé : somme charge × répétitions. */
export function tonnage(sets: SetInput[]): number {
  return round1(sets.reduce((sum, s) => sum + setTonnage(s), 0));
}

/** Densité : volume soulevé par minute (kg/min). */
export function density(tonnageKg: number, durationMin: number): number {
  if (durationMin <= 0 || tonnageKg <= 0) return 0;
  return round1(tonnageKg / durationMin);
}

/** Meilleure série à exactement `reps` répétitions : charge la plus lourde et son tonnage. */
export function bestTonnageAtReps(sets: SetInput[], reps: number): { weightKg: number; tonnageKg: number } | null {
  let best: SetInput | null = null;
  for (const s of sets) {
    if (s.reps !== reps || s.weightKg <= 0) continue;
    if (!best || s.weightKg > best.weightKg) best = s;
  }
  return best ? { weightKg: best.weightKg, tonnageKg: setTonnage(best) } : null;
}

export interface Records {
  best1RM: number;
  /** Charge la plus lourde par nombre de répétitions. */
  bestByReps: Record<number, { weightKg: number; tonnageKg: number }>;
  bestSessionTonnage: number;
  bestDensity: number;
}

export function computeRecords(sessions: SessionInput[]): Records {
  const all = sessions.flatMap((s) => s.sets);
  const bestByReps: Records["bestByReps"] = {};
  for (const reps of new Set(all.map((s) => s.reps))) {
    const best = bestTonnageAtReps(all, reps);
    if (best) bestByReps[reps] = best;
  }
  return {
    best1RM: all.reduce((m, s) => Math.max(m, estimate1RM(s.weightKg, s.reps)), 0),
    bestByReps,
    bestSessionTonnage: sessions.reduce((m, s) => Math.max(m, tonnage(s.sets)), 0),
    bestDensity: sessions.reduce((m, s) => Math.max(m, density(tonnage(s.sets), s.durationMin)), 0),
  };
}

export type RecordKind = "1rm" | "reps" | "tonnage" | "densite";

export interface NewRecord {
  kind: RecordKind;
  value: number;
  previous: number;
  reps?: number;
}

/** Records battus par `current` par rapport à l'historique `previous`. Une première séance n'est pas un record. */
export function detectNewRecords(previous: SessionInput[], current: SessionInput): NewRecord[] {
  if (previous.length === 0 || current.sets.length === 0) return [];
  const before = computeRecords(previous);
  const now = computeRecords([current]);
  const out: NewRecord[] = [];
  if (now.best1RM > before.best1RM) out.push({ kind: "1rm", value: now.best1RM, previous: before.best1RM });
  for (const key of Object.keys(now.bestByReps)) {
    const reps = Number(key);
    const old = before.bestByReps[reps];
    if (old && now.bestByReps[reps].weightKg > old.weightKg) {
      out.push({ kind: "reps", reps, value: now.bestByReps[reps].weightKg, previous: old.weightKg });
    }
  }
  if (now.bestSessionTonnage > before.bestSessionTonnage) {
    out.push({ kind: "tonnage", value: now.bestSessionTonnage, previous: before.bestSessionTonnage });
  }
  if (before.bestDensity > 0 && now.bestDensity > before.bestDensity) {
    out.push({ kind: "densite", value: now.bestDensity, previous: before.bestDensity });
  }
  return out;
}

/** The load for each share of a one-rep max, from 100 % down to 50 %, rounded to the nearest step. */
export function percentTable(oneRm: number, step = 2.5): { percent: number; weight: number; reps: number }[] {
  if (!(oneRm > 0)) return [];
  const out: { percent: number; weight: number; reps: number }[] = [];
  for (let percent = 100; percent >= 50; percent -= 5) {
    const weight = Math.round((oneRm * percent) / 100 / step) * step;
    // Epley turned around: the reps this share of the max allows.
    out.push({ percent, weight, reps: Math.max(1, Math.round(30 * (100 / percent - 1))) });
  }
  return out;
}
