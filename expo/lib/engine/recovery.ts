// How far a muscle has recovered since it was last trained: an estimate from time and the work done.

/** Hours a muscle needs after `hardSets` working sets: two days for a light session, up to four for a heavy one. */
export function hoursNeeded(hardSets: number): number {
  return Math.min(96, Math.max(48, 36 + 4 * hardSets));
}

/** Share recovered, 0 to 100, `hoursSince` hours after a session of `hardSets` working sets. */
export function recoveryPct(hoursSince: number, hardSets: number): number {
  if (hoursSince <= 0) return 0;
  return Math.min(100, Math.round((hoursSince / hoursNeeded(hardSets)) * 100));
}
