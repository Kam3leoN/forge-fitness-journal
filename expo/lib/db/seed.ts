import { sleepDuration } from "../engine/time";
import { type Data, emptyData, type Exercise } from "./types";

const iso = (d: Date) => d.toISOString();
export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function exercise(id: string, name: string, kind: Exercise["kind"], muscle: string, repMin: number, repMax: number, incrementKg: number, extra: Partial<Exercise> = {}): Exercise {
  return {
    id, name, kind, muscle, repMin, repMax, incrementKg, restSec: 0,
    seat: "", backrest: "", grip: "", range: "", machineNotes: "", pain: 0, mobility: 3, bodyNotes: "", ...extra,
  };
}

type Lang = "en" | "fr";

const CATALOG: [id: string, kind: Exercise["kind"], repMin: number, repMax: number, incrementKg: number, names: Record<Lang, [name: string, muscle: string]>][] = [
  ["ex-couche", "libre", 6, 10, 2.5, { en: ["Bench press", "Chest"], fr: ["Développé couché", "Pectoraux"] }],
  ["ex-squat", "libre", 5, 8, 5, { en: ["Barbell squat", "Quads"], fr: ["Squat barre", "Cuisses"] }],
  ["ex-tirage", "machine", 8, 12, 5, { en: ["Lat pulldown", "Back"], fr: ["Tirage vertical", "Dos"] }],
  ["ex-presse", "machine", 10, 15, 10, { en: ["Leg press", "Quads"], fr: ["Presse à cuisses", "Cuisses"] }],
  ["ex-militaire", "libre", 6, 10, 2.5, { en: ["Overhead press", "Shoulders"], fr: ["Développé militaire", "Épaules"] }],
  ["ex-rowing", "machine", 8, 12, 5, { en: ["Seated row", "Back"], fr: ["Rowing assis", "Dos"] }],
  ["ex-curl", "libre", 10, 15, 1, { en: ["Dumbbell curl", "Biceps"], fr: ["Curl haltères", "Biceps"] }],
  ["ex-legcurl", "machine", 10, 15, 5, { en: ["Seated leg curl", "Hamstrings"], fr: ["Leg curl assis", "Ischios"] }],
  ["ex-triceps", "machine", 10, 15, 2.5, { en: ["Cable triceps pushdown", "Triceps"], fr: ["Extension triceps poulie", "Triceps"] }],
  ["ex-souleve", "libre", 3, 6, 5, { en: ["Deadlift", "Back"], fr: ["Soulevé de terre", "Dos"] }],
];

/** Le catalogue de départ, gardé quand les exemples sont effacés. */
export function catalog(lang: Lang = "en"): Exercise[] {
  return CATALOG.map(([id, kind, repMin, repMax, incrementKg, names]) => exercise(id, names[lang][0], kind, names[lang][1], repMin, repMax, incrementKg));
}

/** Un exercice du catalogue encore sous son nom d'origine passe dans la nouvelle langue ; un nom changé à la main reste. */
export function relabel(exercises: Exercise[], from: Lang, to: Lang): Exercise[] {
  const changed: Exercise[] = [];
  for (const e of exercises) {
    const names = CATALOG.find((c) => c[0] === e.id)?.[5];
    if (!names) continue;
    const name = e.name === names[from][0] ? names[to][0] : e.name;
    const muscle = e.muscle === names[from][1] ? names[to][1] : e.muscle;
    if (name !== e.name || muscle !== e.muscle) changed.push({ ...e, name, muscle });
  }
  return changed;
}

const SAMPLE_TEXT = {
  en: {
    grip: "Wide, overhand", range: "Down to the upper chest", machineNotes: "Thigh pad notch 3", seat: "Backrest notch 2", range2: "Knees at 90°",
    bodyNotes: "Left knee sensitive when the feet are too low",
    journal: [["Bar hang", "Lower back loose after 3 × 40 s"], ["Stretching", "Tight hamstrings after the leg press"], ["Walk", ""], ["Lying breathing", "Legs raised"], ["Foam roller", "Quads and lats"]],
  },
  fr: {
    grip: "Large, pronation", range: "Jusqu'au haut du torse", machineNotes: "Cale-cuisses cran 3", seat: "Dossier cran 2", range2: "Genoux à 90°",
    bodyNotes: "Genou gauche sensible si les pieds sont trop bas",
    journal: [["Suspension à la barre", "Bas du dos relâché après 3 × 40 s"], ["Étirements", "Ischios raides après la presse"], ["Marche", ""], ["Respiration allongé", "Jambes surélevées"], ["Rouleau de massage", "Quadriceps et dorsaux"]],
  },
};

/** Cinq semaines d'exemples, avec une séance en cours aujourd'hui. */
export function sampleData(now: Date, lang: Lang = "en"): Data {
  const data = emptyData();
  const text = SAMPLE_TEXT[lang];
  data.exercises = catalog(lang).map((e) =>
    e.id === "ex-tirage"
      ? { ...e, seat: "4", backrest: "", grip: text.grip, range: text.range, machineNotes: text.machineNotes }
      : e.id === "ex-presse"
        ? { ...e, seat: text.seat, backrest: "2", range: text.range2, pain: 1, mobility: 4, bodyNotes: text.bodyNotes }
        : e,
  );
  data.settings = [
    { id: "sample", value: "1" },
    { id: "sex", value: "H" },
    { id: "sporty", value: "1" },
    { id: "heightCm", value: "178" },
  ];

  // Lundi : poussée ; mercredi : jambes ; vendredi : tirage.
  const plans: { weekday: number; items: [string, number, number, number][] }[] = [
    { weekday: 1, items: [["ex-couche", 60, 8, 3], ["ex-militaire", 35, 8, 3], ["ex-triceps", 22.5, 12, 3]] },
    { weekday: 3, items: [["ex-squat", 80, 6, 4], ["ex-presse", 140, 12, 3], ["ex-legcurl", 40, 12, 3]] },
    { weekday: 5, items: [["ex-tirage", 55, 10, 3], ["ex-rowing", 50, 10, 3], ["ex-curl", 12, 12, 3]] },
  ];
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  let n = 0;
  for (let back = 35; back >= 1; back--) {
    const day = new Date(today);
    day.setDate(day.getDate() - back);
    const plan = plans.find((p) => p.weekday === day.getDay());
    // Deux séances manquées : une semaine chargée et un vendredi de repos.
    if (!plan || back === 23 || back === 9) continue;
    const week = Math.floor((35 - back) / 7);
    const start = new Date(day);
    start.setHours(18, 30 + ((back * 7) % 9) - 4, 0, 0);
    const sessionId = `s-${++n}`;
    let t = start.getTime() + 6 * 60000;
    for (const [exerciseId, base, reps, count] of plan.items) {
      const ex = data.exercises.find((e) => e.id === exerciseId)!;
      for (let i = 0; i < count; i++) {
        const rest = i === 0 ? 0 : 95 + ((back + i) % 4) * 15;
        t += rest * 1000 + 50000;
        data.sets.push({
          id: `${sessionId}-${exerciseId}-${i}`,
          sessionId,
          exerciseId,
          weightKg: base + Math.floor(week / 2) * ex.incrementKg,
          reps: reps + (week % 2) - (i === count - 1 ? 1 : 0),
          doneAt: iso(new Date(t)),
          restSec: rest,
        });
      }
      t += 3 * 60000;
    }
    data.sessions.push({ id: sessionId, startedAt: iso(start), endedAt: iso(new Date(t)), note: "" });
  }

  // Aujourd'hui : une séance commencée il y a 25 minutes.
  const started = new Date(now.getTime() - 25 * 60000);
  data.sessions.push({ id: "s-now", startedAt: iso(started), endedAt: null, note: "" });
  [[62.5, 9, 22], [62.5, 9, 19], [62.5, 8, 16]].forEach(([w, r, ago], i) =>
    data.sets.push({ id: `s-now-c-${i}`, sessionId: "s-now", exerciseId: "ex-couche", weightKg: w, reps: r, doneAt: iso(new Date(now.getTime() - ago * 60000)), restSec: i === 0 ? 0 : 130 }),
  );
  [[37.5, 8, 9], [37.5, 7, 6]].forEach(([w, r, ago], i) =>
    data.sets.push({ id: `s-now-m-${i}`, sessionId: "s-now", exerciseId: "ex-militaire", weightKg: w, reps: r, doneAt: iso(new Date(now.getTime() - ago * 60000)), restSec: i === 0 ? 0 : 125 }),
  );

  for (let back = 13; back >= 0; back--) {
    const day = new Date(today);
    day.setDate(day.getDate() - back);
    const bed = `${back % 5 === 0 ? "00" : "23"}:${back % 5 === 0 ? "20" : String(10 + (back % 4) * 10)}`;
    const wake = `0${back % 7 === 0 ? 8 : 6}:${back % 3 === 0 ? "45" : "50"}`;
    data.sleep.push({ id: `sl-${back}`, date: dayKey(day), bedTime: bed, wakeTime: wake, totalMin: sleepDuration(bed, wake) });
  }

  [28, 14, 0].forEach((back, i) => {
    const day = new Date(today);
    day.setDate(day.getDate() - back);
    data.body.push({
      id: `b-${i}`, date: dayKey(day), weightKg: 78.4 + i * 0.4, neckCm: 39, chestCm: 102 + i * 0.5, armCm: 36 + i * 0.3,
      forearmCm: 29.5, wristCm: 17.5, waistCm: 84 - i * 0.5, hipsCm: 97, thighCm: 58 + i * 0.4, calfCm: 38,
    });
  });

  const journal: [number, "recuperation" | "decompression", number, number, number][] = [
    [1, "decompression", 5, 2, 4],
    [2, "recuperation", 15, 3, 3],
    [4, "recuperation", 40, 1, 4],
    [6, "decompression", 10, 2, 4],
    [8, "recuperation", 12, 3, 3],
  ];
  journal.forEach(([back, kind, durationMin, soreness, energy], i) => {
    const [activity, note] = text.journal[i];
    const day = new Date(today);
    day.setDate(day.getDate() - back);
    data.recovery.push({ id: `r-${i}`, date: dayKey(day), kind, activity, durationMin, soreness, energy, note, distanceKm: i === 2 ? 3.2 : null });
  });
  return data;
}
