// Brings the nights and weigh-ins a watch or a scale wrote to Health Connect into the journal.
import { newId, put, getData } from "./db/store";
import { newNights, newWeights, nightsByDay } from "./engine/health";
import { readSleeps, readWeights } from "./health";

export interface Imported {
  nights: number;
  weights: number;
}

/** Adds what the journal does not have yet for the last `days` days; nothing the user typed is replaced. */
export async function importHealth(days = 30): Promise<Imported> {
  const [sleeps, weights] = await Promise.all([readSleeps(days).catch(() => []), readWeights(days).catch(() => [])]);
  const data = getData();
  const nights = newNights(nightsByDay(sleeps), data.sleep);
  for (const n of nights) put("sleep", { id: newId("sl"), date: n.date, bedTime: n.bedTime, wakeTime: n.wakeTime, totalMin: n.totalMin });
  const added = newWeights(weights, data.body);
  for (const w of added) {
    const same = data.body.find((b) => b.date === w.date);
    put("body", same ? { ...same, weightKg: w.weightKg } : { id: newId("b"), date: w.date, weightKg: w.weightKg, neckCm: null, chestCm: null, armCm: null, forearmCm: null, wristCm: null, waistCm: null, hipsCm: null, thighCm: null, calfCm: null });
  }
  return { nights: nights.length, weights: added.length };
}
