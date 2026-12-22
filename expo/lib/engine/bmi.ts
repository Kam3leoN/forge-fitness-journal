// Body mass index: where a weight stands for a height, and the weights that count as healthy or ideal.

export type BmiBand = "under" | "healthy" | "over" | "obese";

/** WHO bands: healthy is 18.5 up to 25. */
export const BMI_HEALTHY = { min: 18.5, max: 25, ideal: 22 } as const;

export function bmi(weightKg: number, heightCm: number): number | null {
  if (!(weightKg > 0) || !(heightCm > 0)) return null;
  return weightKg / (heightCm / 100) ** 2;
}

export function bmiBand(value: number): BmiBand {
  if (value < BMI_HEALTHY.min) return "under";
  if (value < BMI_HEALTHY.max) return "healthy";
  return value < 30 ? "over" : "obese";
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** The weight that gives a BMI at this height. */
export const weightAtBmi = (value: number, heightCm: number) => round1(value * (heightCm / 100) ** 2);

export interface IdealWeight {
  /** Healthy range, BMI 18.5 to 25. */
  minKg: number;
  maxKg: number;
  /** Middle of the healthy range, BMI 22. */
  idealKg: number;
  /** Lorentz formula, which depends on sex. */
  lorentzKg: number;
}

export function idealWeight(heightCm: number, sex: "H" | "F"): IdealWeight | null {
  if (!(heightCm > 0)) return null;
  return {
    minKg: weightAtBmi(BMI_HEALTHY.min, heightCm),
    maxKg: weightAtBmi(BMI_HEALTHY.max, heightCm),
    idealKg: weightAtBmi(BMI_HEALTHY.ideal, heightCm),
    lorentzKg: round1(heightCm - 100 - (heightCm - 150) / (sex === "F" ? 2.5 : 4)),
  };
}

/** Kilograms to lose (negative) or gain (positive) to enter the healthy range; 0 inside it. */
export function toHealthy(weightKg: number, heightCm: number): number {
  const ideal = idealWeight(heightCm, "H");
  if (!ideal) return 0;
  if (weightKg > ideal.maxKg) return round1(ideal.maxKg - weightKg);
  if (weightKg < ideal.minKg) return round1(ideal.minKg - weightKg);
  return 0;
}
