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

/** Le catalogue de départ, gardé quand les exemples sont effacés. */
export function catalog(): Exercise[] {
  return [
    exercise("ex-couche", "Développé couché", "libre", "Pectoraux", 6, 10, 2.5),
    exercise("ex-squat", "Squat barre", "libre", "Cuisses", 5, 8, 5),
    exercise("ex-tirage", "Tirage vertical", "machine", "Dos", 8, 12, 5),
    exercise("ex-presse", "Presse à cuisses", "machine", "Cuisses", 10, 15, 10),
    exercise("ex-militaire", "Développé militaire", "libre", "Épaules", 6, 10, 2.5),
    exercise("ex-rowing", "Rowing assis", "machine", "Dos", 8, 12, 5),
    exercise("ex-curl", "Curl haltères", "libre", "Biceps", 10, 15, 1),
    exercise("ex-legcurl", "Leg curl assis", "machine", "Ischios", 10, 15, 5),
    exercise("ex-triceps", "Extension triceps poulie", "machine", "Triceps", 10, 15, 2.5),
    exercise("ex-souleve", "Soulevé de terre", "libre", "Dos", 3, 6, 5),
  ];
}

/** Cinq semaines d'exemples, avec une séance en cours aujourd'hui. */
export function sampleData(now: Date): Data {
  const data = emptyData();
  data.exercises = catalog().map((e) =>
    e.id === "ex-tirage"
      ? { ...e, seat: "4", backrest: "", grip: "Large, pronation", range: "Jusqu'au haut du torse", machineNotes: "Cale-cuisses cran 3" }
      : e.id === "ex-presse"
        ? { ...e, seat: "Dossier cran 2", backrest: "2", range: "Genoux à 90°", pain: 1, mobility: 4, bodyNotes: "Genou gauche sensible si les pieds sont trop bas" }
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

  const journal: [number, "recuperation" | "decompression", string, number, number, number, string][] = [
    [1, "decompression", "Suspension à la barre", 5, 2, 4, "Bas du dos relâché après 3 × 40 s"],
    [2, "recuperation", "Étirements", 15, 3, 3, "Ischios raides après la presse"],
    [4, "recuperation", "Marche", 40, 1, 4, ""],
    [6, "decompression", "Respiration allongé", 10, 2, 4, "Jambes surélevées"],
    [8, "recuperation", "Rouleau de massage", 12, 3, 3, "Quadriceps et dorsaux"],
  ];
  journal.forEach(([back, kind, activity, durationMin, soreness, energy, note], i) => {
    const day = new Date(today);
    day.setDate(day.getDate() - back);
    data.recovery.push({ id: `r-${i}`, date: dayKey(day), kind, activity, durationMin, soreness, energy, note });
  });
  return data;
}
