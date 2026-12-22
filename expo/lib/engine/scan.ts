// Reading a training sheet with the model on the phone: the question asked and what comes back.

export const SCAN_PROMPT =
  'This photo is a strength training sheet. List every exercise on it. Answer with JSON only, in this shape: {"exercises":[{"name":"Bench press","sets":3,"reps":"8-12","restSec":90}]}. ' +
  "Keep each exercise name as written on the sheet. Use 0 for a value the sheet does not give. No text outside the JSON.";

export interface ScanItem {
  name: string;
  sets: number;
  repMin: number;
  repMax: number;
  restSec: number;
}

const int = (v: unknown) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** Reads the model's answer, with or without a code fence around the JSON. Empty when nothing usable. */
export function parseScan(text: string): ScanItem[] {
  const from = text.indexOf("{");
  const to = text.lastIndexOf("}");
  if (from < 0 || to <= from) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.slice(from, to + 1));
  } catch {
    return [];
  }
  const list = (parsed as { exercises?: unknown }).exercises;
  if (!Array.isArray(list)) return [];
  const out: ScanItem[] = [];
  for (const raw of list as Record<string, unknown>[]) {
    const name = String(raw?.name ?? "").trim();
    if (!name) continue;
    const reps = (String(raw.reps ?? "").match(/\d+/g) ?? []).map(Number).filter((n) => n > 0);
    const repMin = int(raw.repMin) || reps[0] || 0;
    const repMax = Math.max(repMin, int(raw.repMax) || reps[reps.length - 1] || 0);
    out.push({ name, sets: int(raw.sets), repMin, repMax, restSec: int(raw.restSec ?? raw.rest) });
  }
  return out;
}

export const normalizeName = (name: string) =>
  name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/** The catalog exercise a scanned name refers to, or null when it is a new one. */
export function matchExercise(name: string, catalog: { id: string; name: string }[]): string | null {
  const wanted = normalizeName(name);
  if (!wanted) return null;
  const exact = catalog.find((e) => normalizeName(e.name) === wanted);
  if (exact) return exact.id;
  if (wanted.length < 5) return null;
  return catalog.find((e) => normalizeName(e.name).length >= 5 && (normalizeName(e.name).includes(wanted) || wanted.includes(normalizeName(e.name))))?.id ?? null;
}
