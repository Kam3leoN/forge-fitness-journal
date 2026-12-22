// What a set is beyond its load: how long it took, the rest before it, and whether it counts for records.

export const SET_KINDS = ["work", "warmup", "drop", "failure"] as const;
export type SetKind = (typeof SET_KINDS)[number];

/** A stored kind read back; anything unknown is a working set. */
export const kindOf = (set: { kind?: string | null }): SetKind => SET_KINDS.find((k) => k === set.kind) ?? "work";

/** Warm-up sets are kept in the journal but never count for records or for the next target. */
export function counted<T extends { kind?: string | null }>(sets: T[]): T[] {
  return sets.filter((s) => kindOf(s) !== "warmup");
}

const REST_LIMIT = 900;
const WORK_LIMIT = 1800;

/**
 * Timing of a set being logged.
 * - `workSec`: from "Start the set" to "Log the set"; 0 when the set was not started, or was left running over half an hour.
 * - `restSec`: from the previous set's end to this one's start (to its end when it was not started); 0 for a first set or past a quarter of an hour.
 */
export function setTiming(startedAt: Date | null, doneAt: Date, previousDoneAt: Date | null): { workSec: number; restSec: number } {
  const span = startedAt ? Math.round((doneAt.getTime() - startedAt.getTime()) / 1000) : 0;
  const workSec = span > 0 && span <= WORK_LIMIT ? span : 0;
  const restEnd = workSec > 0 && startedAt ? startedAt : doneAt;
  const gap = previousDoneAt ? Math.round((restEnd.getTime() - previousDoneAt.getTime()) / 1000) : 0;
  return { workSec, restSec: gap > 0 && gap <= REST_LIMIT ? gap : 0 };
}

/** Average time under the bar of the timed sets, in seconds; 0 when none was timed. */
export function averageWork(sets: { workSec?: number | null }[]): number {
  const timed = sets.map((s) => s.workSec ?? 0).filter((n) => n > 0);
  return timed.length ? Math.round(timed.reduce((a, b) => a + b, 0) / timed.length) : 0;
}

/**
 * Warm-up sets before a working load: 40 % × 8, 60 % × 5, 80 % × 3, each rounded to what can be loaded
 * (`stepKg`, never under `floorKg`, the empty bar). Steps that end at the working load, or repeat, are dropped.
 */
export function warmupSets(targetKg: number, stepKg: number, floorKg = 0): { weightKg: number; reps: number }[] {
  if (targetKg <= 0 || stepKg <= 0) return [];
  const out: { weightKg: number; reps: number }[] = [];
  for (const [share, reps] of [[0.4, 8], [0.6, 5], [0.8, 3]] as const) {
    const raw = Math.max(floorKg, targetKg * share);
    const weightKg = Math.round((floorKg + Math.round((raw - floorKg) / stepKg) * stepKg) * 100) / 100;
    if (weightKg <= 0 || weightKg >= targetKg || out.some((s) => s.weightKg === weightKg)) continue;
    out.push({ weightKg, reps });
  }
  return out;
}
