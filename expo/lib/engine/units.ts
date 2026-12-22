// Units: everything is stored in kilograms and kilometres; these convert for display and input.
export type WeightUnit = "kg" | "lb";
export type DistanceUnit = "km" | "mi";

export const KG_PER_LB = 0.45359237;
export const KM_PER_MI = 1.609344;

const round = (value: number, digits: number) => Math.round(value * 10 ** digits) / 10 ** digits;

/** Kilograms to the display unit, to one decimal. */
export const fromKg = (kg: number, unit: WeightUnit) => round(unit === "lb" ? kg / KG_PER_LB : kg, 1);
/** A typed value in the display unit back to kilograms. */
export const toKg = (value: number, unit: WeightUnit) => (unit === "lb" ? round(value * KG_PER_LB, 4) : value);

export const fromKm = (km: number, unit: DistanceUnit) => round(unit === "mi" ? km / KM_PER_MI : km, 2);
export const toKm = (value: number, unit: DistanceUnit) => (unit === "mi" ? round(value * KM_PER_MI, 4) : value);

/** The size of one tap on the weight stepper, in the display unit. */
export function stepFor(incrementKg: number, unit: WeightUnit): number {
  if (unit === "kg") return incrementKg;
  return incrementKg >= 5 ? 10 : incrementKg >= 2.5 ? 5 : 2.5;
}
