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

const clean = (list: number[]) => [...new Set(list.filter((p) => Number.isFinite(p) && p > 0).map((p) => Math.round(p * 100) / 100))].sort((a, b) => b - a);

export interface PlateSet {
  /** Every plate the gym has, heaviest first. */
  all: number[];
  /** The ones the calculator may use. */
  available: number[];
}

/** A new plate joins the set and is available at once; a plate already there changes nothing. */
export function addPlate(set: PlateSet, plate: number): PlateSet {
  if (!(plate > 0)) return set;
  return { all: clean([...set.all, plate]), available: clean([...set.available, plate]) };
}

/** A plate that left the gym leaves both lists. */
export function removePlate(set: PlateSet, plate: number): PlateSet {
  return { all: set.all.filter((p) => p !== plate), available: set.available.filter((p) => p !== plate) };
}

/** Corrects a plate's weight in place, keeping whether it is available. */
export function editPlate(set: PlateSet, from: number, to: number): PlateSet {
  if (!(to > 0) || from === to) return set;
  const swap = (list: number[]) => clean(list.map((p) => (p === from ? to : p)));
  return { all: swap(set.all), available: swap(set.available) };
}

export function togglePlate(set: PlateSet, plate: number): PlateSet {
  return { all: set.all, available: set.available.includes(plate) ? set.available.filter((p) => p !== plate) : clean([...set.available, plate]) };
}
