import { useData } from "./db/store";
import { type Prefs, readPrefs } from "./engine/prefs";
import { firstWeekday } from "./engine/week";
import { deviceLocale } from "./locale";

export type { Prefs } from "./engine/prefs";

/** The user's options; a screen that reads them redraws when one changes. */
export function usePrefs(): Prefs & { firstWeekday: 0 | 1 } {
  const { settings } = useData();
  const device = deviceLocale();
  const prefs = readPrefs(settings, device);
  return { ...prefs, firstWeekday: firstWeekday(prefs.weekStart, device) };
}

/** The plates and the bar for the unit in use. */
export function loadout(prefs: Prefs) {
  return prefs.weightUnit === "lb" ? { plates: prefs.platesLb, bar: prefs.barLb } : { plates: prefs.platesKg, bar: prefs.barKg };
}
