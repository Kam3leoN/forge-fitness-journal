// The built-in exercises, each named in both languages. Programs refer to them by id.
import type { Exercise } from "../db/types";

type Lang = "en" | "fr";
type Kind = Exercise["kind"];

const MUSCLES = {
  chest: ["Chest", "Pectoraux"], back: ["Back", "Dos"], quads: ["Quads", "Cuisses"], hams: ["Hamstrings", "Ischios"],
  glutes: ["Glutes", "Fessiers"], shoulders: ["Shoulders", "Épaules"], biceps: ["Biceps", "Biceps"], triceps: ["Triceps", "Triceps"],
  calves: ["Calves", "Mollets"], core: ["Core", "Abdominaux"], full: ["Full body", "Corps entier"],
} as const;

const M: Kind = "machine";
const L: Kind = "libre";
const C: Kind = "corps";

/** id (without "ex-"), kind, rep range, smallest load step in kg, muscle, English name, French name. */
const ROWS: [string, Kind, number, number, number, keyof typeof MUSCLES, string, string][] = [
  ["couche", L, 6, 10, 2.5, "chest", "Bench press", "Développé couché"],
  ["squat", L, 5, 8, 5, "quads", "Barbell squat", "Squat barre"],
  ["tirage", M, 8, 12, 5, "back", "Lat pulldown", "Tirage vertical"],
  ["presse", M, 10, 15, 10, "quads", "Leg press", "Presse à cuisses"],
  ["militaire", L, 6, 10, 2.5, "shoulders", "Overhead press", "Développé militaire"],
  ["rowing", M, 8, 12, 5, "back", "Seated row", "Rowing assis"],
  ["curl", L, 10, 15, 1, "biceps", "Dumbbell curl", "Curl haltères"],
  ["legcurl", M, 10, 15, 5, "hams", "Seated leg curl", "Leg curl assis"],
  ["triceps", M, 10, 15, 2.5, "triceps", "Cable triceps pushdown", "Extension triceps poulie"],
  ["souleve", L, 3, 6, 5, "back", "Deadlift", "Soulevé de terre"],
  ["incline-bench", L, 6, 10, 2.5, "chest", "Incline bench press", "Développé incliné barre"],
  ["incline-db", L, 8, 12, 2, "chest", "Incline dumbbell press", "Développé incliné haltères"],
  ["db-bench", L, 8, 12, 2, "chest", "Dumbbell bench press", "Développé couché haltères"],
  ["db-floor", L, 8, 12, 2, "chest", "Dumbbell floor press", "Développé haltères au sol"],
  ["chest-press", M, 8, 12, 5, "chest", "Chest press machine", "Presse pectoraux"],
  ["pec-fly", M, 12, 15, 5, "chest", "Pec deck fly", "Butterfly"],
  ["cable-fly", M, 12, 15, 2.5, "chest", "Cable fly", "Écarté poulie"],
  ["dips", C, 6, 12, 0, "chest", "Dips", "Dips"],
  ["pushup", C, 8, 15, 0, "chest", "Push-up", "Pompes"],
  ["diamond-pushup", C, 6, 12, 0, "triceps", "Diamond push-up", "Pompes diamant"],
  ["pike-pushup", C, 5, 10, 0, "shoulders", "Pike push-up", "Pompes piquées"],
  ["barbell-row", L, 6, 10, 2.5, "back", "Barbell row", "Rowing barre"],
  ["db-row", L, 8, 12, 2, "back", "Dumbbell row", "Rowing haltère"],
  ["tbar-row", L, 8, 12, 2.5, "back", "T-bar row", "Rowing T-bar"],
  ["chest-row", M, 8, 12, 5, "back", "Chest-supported row", "Rowing buste appuyé"],
  ["pullup", C, 5, 10, 0, "back", "Pull-up", "Tractions"],
  ["chinup", C, 4, 8, 0, "back", "Chin-up", "Tractions supination"],
  ["inverted-row", C, 6, 12, 0, "back", "Inverted row", "Rowing inversé"],
  ["cable-pullover", M, 12, 15, 2.5, "back", "Straight-arm pulldown", "Pull-over poulie"],
  ["shrug", L, 10, 15, 5, "back", "Shrug", "Shrug"],
  ["back-ext", C, 10, 15, 0, "back", "Back extension", "Extension lombaire"],
  ["face-pull", M, 12, 15, 2.5, "shoulders", "Face pull", "Face pull"],
  ["db-press", L, 8, 12, 2, "shoulders", "Dumbbell shoulder press", "Développé épaules haltères"],
  ["arnold-press", L, 8, 12, 2, "shoulders", "Arnold press", "Développé Arnold"],
  ["lateral", L, 12, 15, 1, "shoulders", "Lateral raise", "Élévations latérales"],
  ["cable-lateral", M, 12, 15, 1.25, "shoulders", "Cable lateral raise", "Élévations latérales poulie"],
  ["rear-fly", M, 12, 15, 5, "shoulders", "Reverse pec deck", "Butterfly inversé"],
  ["rear-db", L, 12, 15, 1, "shoulders", "Rear delt fly", "Oiseau haltères"],
  ["upright-row", L, 10, 12, 2.5, "shoulders", "Upright row", "Rowing menton"],
  ["barbell-curl", L, 8, 12, 2.5, "biceps", "Barbell curl", "Curl barre"],
  ["hammer", L, 10, 15, 1, "biceps", "Hammer curl", "Curl marteau"],
  ["preacher", M, 10, 15, 2.5, "biceps", "Preacher curl", "Curl pupitre"],
  ["incline-curl", L, 10, 15, 1, "biceps", "Incline dumbbell curl", "Curl incliné haltères"],
  ["cable-curl", M, 10, 15, 2.5, "biceps", "Cable curl", "Curl poulie"],
  ["skull", L, 8, 12, 2.5, "triceps", "Skull crusher", "Barre au front"],
  ["overhead-ext", M, 10, 15, 2.5, "triceps", "Overhead cable extension", "Extension triceps nuque poulie"],
  ["db-triceps", L, 10, 15, 1, "triceps", "Dumbbell overhead extension", "Extension triceps haltère"],
  ["close-bench", L, 6, 10, 2.5, "triceps", "Close-grip bench press", "Développé couché prise serrée"],
  ["bench-dip", C, 10, 15, 0, "triceps", "Bench dip", "Dips sur banc"],
  ["front-squat", L, 5, 8, 2.5, "quads", "Front squat", "Squat avant"],
  ["goblet", L, 8, 12, 2, "quads", "Goblet squat", "Squat gobelet"],
  ["leg-ext", M, 12, 15, 5, "quads", "Leg extension", "Leg extension"],
  ["lunge", L, 8, 12, 2, "quads", "Dumbbell lunge", "Fentes haltères"],
  ["split-squat", L, 8, 12, 2, "quads", "Bulgarian split squat", "Squat bulgare"],
  ["step-up", L, 8, 12, 2, "quads", "Step-up", "Montées sur banc"],
  ["bw-squat", C, 12, 20, 0, "quads", "Bodyweight squat", "Squat au poids du corps"],
  ["bw-lunge", C, 10, 15, 0, "quads", "Bodyweight lunge", "Fentes au poids du corps"],
  ["jump-squat", C, 6, 12, 0, "quads", "Jump squat", "Squat sauté"],
  ["box-jump", C, 3, 5, 0, "quads", "Box jump", "Saut sur box"],
  ["rdl", L, 8, 12, 5, "hams", "Romanian deadlift", "Soulevé de terre roumain"],
  ["db-rdl", L, 8, 12, 2, "hams", "Dumbbell Romanian deadlift", "Soulevé roumain haltères"],
  ["hip-thrust", L, 8, 12, 5, "glutes", "Hip thrust", "Hip thrust"],
  ["glute-bridge", C, 12, 20, 0, "glutes", "Glute bridge", "Pont fessier"],
  ["kickback", M, 12, 15, 2.5, "glutes", "Cable glute kickback", "Kickback fessier poulie"],
  ["pull-through", M, 12, 15, 2.5, "glutes", "Cable pull-through", "Pull-through poulie"],
  ["abductor", M, 15, 20, 5, "glutes", "Hip abduction machine", "Machine abducteurs"],
  ["kb-swing", L, 12, 20, 4, "glutes", "Kettlebell swing", "Swing kettlebell"],
  ["calf", M, 10, 15, 5, "calves", "Standing calf raise", "Mollets debout"],
  ["seated-calf", M, 12, 20, 5, "calves", "Seated calf raise", "Mollets assis"],
  ["calf-raise", C, 12, 20, 0, "calves", "Single-leg calf raise", "Mollets sur une jambe"],
  ["plank", C, 30, 60, 0, "core", "Plank (seconds)", "Gainage (secondes)"],
  ["hollow", C, 20, 40, 0, "core", "Hollow hold (seconds)", "Position creuse (secondes)"],
  ["l-sit", C, 10, 20, 0, "core", "L-sit (seconds)", "L-sit (secondes)"],
  ["crunch", M, 10, 15, 2.5, "core", "Cable crunch", "Crunch poulie"],
  ["leg-raise", C, 8, 15, 0, "core", "Hanging leg raise", "Relevé de jambes suspendu"],
  ["ab-wheel", C, 8, 12, 0, "core", "Ab wheel", "Roue abdominale"],
  ["russian-twist", C, 15, 20, 0, "core", "Russian twist", "Rotation russe"],
  ["mountain-climber", C, 20, 30, 0, "core", "Mountain climber", "Mountain climber"],
  ["burpee", C, 8, 12, 0, "full", "Burpee", "Burpee"],
  ["thruster", L, 10, 12, 2, "full", "Dumbbell thruster", "Thruster haltères"],
  ["power-clean", L, 2, 4, 2.5, "full", "Power clean", "Épaulé"],
  ["band-press", C, 12, 20, 0, "chest", "Band chest press", "Développé élastique"],
  ["band-row", C, 12, 20, 0, "back", "Band row", "Rowing élastique"],
  ["band-ohp", C, 10, 15, 0, "shoulders", "Band overhead press", "Développé épaules élastique"],
  ["band-lateral", C, 12, 20, 0, "shoulders", "Band lateral raise", "Élévations latérales élastique"],
  ["band-pull-apart", C, 15, 20, 0, "shoulders", "Band pull-apart", "Écarté élastique"],
  ["band-face-pull", C, 15, 20, 0, "shoulders", "Band face pull", "Face pull élastique"],
  ["band-curl", C, 12, 20, 0, "biceps", "Band curl", "Curl élastique"],
  ["band-pushdown", C, 12, 20, 0, "triceps", "Band pushdown", "Extension triceps élastique"],
  ["band-squat", C, 12, 20, 0, "quads", "Band squat", "Squat élastique"],
  ["band-rdl", C, 12, 20, 0, "hams", "Band good morning", "Good morning élastique"],
];

const at = (lang: Lang) => (lang === "fr" ? 1 : 0);

export const CATALOG_IDS = ROWS.map((r) => `ex-${r[0]}`);
/** The ten exercises a new journal starts with; the others join when a program or a search needs them. */
export const STARTER_IDS = CATALOG_IDS.slice(0, 10);

export function blankExercise(id: string, name: string, kind: Kind = "machine"): Exercise {
  return {
    id, name, kind, muscle: "", repMin: 8, repMax: 12, incrementKg: 2.5, restSec: 0,
    seat: "", backrest: "", grip: "", range: "", machineNotes: "", pain: 0, mobility: 3, bodyNotes: "",
  };
}

/** Every built-in exercise, named in `lang`. */
export function catalog(lang: Lang = "en"): Exercise[] {
  return ROWS.map(([id, kind, repMin, repMax, incrementKg, muscle, en, fr]) => ({
    ...blankExercise(`ex-${id}`, lang === "fr" ? fr : en, kind), muscle: MUSCLES[muscle][at(lang)], repMin, repMax, incrementKg,
  }));
}

/** A built-in exercise still under its original name moves to the new language; a name changed by hand stays. */
export function relabel(exercises: Exercise[], from: Lang, to: Lang): Exercise[] {
  const before = new Map(catalog(from).map((e) => [e.id, e]));
  const after = new Map(catalog(to).map((e) => [e.id, e]));
  const changed: Exercise[] = [];
  for (const e of exercises) {
    const a = before.get(e.id);
    const b = after.get(e.id);
    if (!a || !b) continue;
    const name = e.name === a.name ? b.name : e.name;
    const muscle = e.muscle === a.muscle ? b.muscle : e.muscle;
    if (name !== e.name || muscle !== e.muscle) changed.push({ ...e, name, muscle });
  }
  return changed;
}
