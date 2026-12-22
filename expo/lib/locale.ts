// What the whole app reads to speak and count the user's way. Set once per render at the root, from the options.
import type { Lang } from "./engine/prefs";
import type { DistanceUnit, WeightUnit } from "./engine/units";

export const locale: { lang: Lang; weightUnit: WeightUnit; distanceUnit: DistanceUnit } = { lang: "en", weightUnit: "kg", distanceUnit: "km" };

export function applyLocale(next: typeof locale) {
  locale.lang = next.lang;
  locale.weightUnit = next.weightUnit;
  locale.distanceUnit = next.distanceUnit;
}

/** The phone's language and region, such as "fr-FR". */
export function deviceLocale(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale || "en";
  } catch {
    return "en";
  }
}
