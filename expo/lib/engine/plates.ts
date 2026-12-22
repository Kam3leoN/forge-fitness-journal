// Plate calculator: which plates go on each side of the bar.

export interface PlateLoad {
  /** Plates for one side, heaviest first. */
  perSide: number[];
  /** What the available plates cannot make up, for the whole bar. */
  missing: number;
}

/** Null when the target is lighter than the bar. Plates are assumed available in pairs, as many as needed. */
export function platesPerSide(total: number, bar: number, plates: number[]): PlateLoad | null {
  if (total < bar) return null;
  let side = Math.round(((total - bar) / 2) * 1000) / 1000;
  const perSide: number[] = [];
  for (const plate of [...plates].filter((p) => p > 0).sort((a, b) => b - a)) {
    while (side >= plate - 1e-9) {
      perSide.push(plate);
      side = Math.round((side - plate) * 1000) / 1000;
    }
  }
  return { perSide, missing: Math.round(side * 2 * 100) / 100 };
}
