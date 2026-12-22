// The program library: each program is a rotation of days, each day a list of built-in exercises or a cardio block.
// The user gave the program names; the days were written here from what each name describes.

export interface ProgramItem {
  exerciseId: string;
  sets: number;
  repMin: number;
  repMax: number;
}

export interface ProgramDay {
  name: { en: string; fr: string };
  items: ProgramItem[];
  /** A day without lifting: minutes of cardio and what to do. */
  cardio?: { minutes: number; note: { en: string; fr: string } };
}

export type ProgramLevel = "beginner" | "intermediate" | "advanced";
export type ProgramGroup = "start" | "strength" | "muscle" | "focus" | "home" | "conditioning";

export interface Program {
  id: string;
  name: { en: string; fr: string };
  level: ProgramLevel;
  group: ProgramGroup;
  days: ProgramDay[];
}

/** "couche 4x6-8, squat 3x5" → the day's items; a single number is both ends of the range. */
export function parseItems(text: string): ProgramItem[] {
  return text.split(",").map((part) => {
    const match = /^\s*([a-z0-9-]+)\s+(\d+)x(\d+)(?:-(\d+))?\s*$/.exec(part);
    if (!match) throw new Error(`Unreadable program item: "${part}"`);
    const repMin = Number(match[3]);
    return { exerciseId: `ex-${match[1]}`, sets: Number(match[2]), repMin, repMax: match[4] ? Number(match[4]) : repMin };
  });
}

const day = (en: string, fr: string, items: string): ProgramDay => ({ name: { en, fr }, items: parseItems(items) });
const cardio = (en: string, fr: string, minutes: number, noteEn: string, noteFr: string): ProgramDay => ({ name: { en, fr }, items: [], cardio: { minutes, note: { en: noteEn, fr: noteFr } } });

const D = {
  fbA: day("Full body A", "Corps entier A", "squat 3x5-8, couche 3x6-10, rowing 3x8-12, db-press 2x8-12, legcurl 2x10-15, plank 3x30-60"),
  fbB: day("Full body B", "Corps entier B", "souleve 3x5, militaire 3x6-10, tirage 3x8-12, presse 3x10-15, incline-db 2x8-12, curl 2x10-15"),
  fbC: day("Full body C", "Corps entier C", "goblet 3x8-12, chest-press 3x8-12, db-row 3x8-12, rdl 3x8-12, lateral 2x12-15, triceps 2x10-15"),
  minA: day("Squat · Bench · Row", "Squat · Couché · Rowing", "squat 3x5-8, couche 3x5-8, barbell-row 3x6-10"),
  minB: day("Deadlift · Press · Pull-up", "Soulevé · Militaire · Tractions", "souleve 2x5, militaire 3x5-8, pullup 3x5-10"),
  minC: day("Press · Incline · Pulldown", "Presse · Incliné · Tirage", "presse 3x8-12, incline-db 3x8-12, tirage 3x8-12"),
  upA: day("Upper A", "Haut du corps A", "couche 3x6-10, rowing 3x8-12, db-press 3x8-12, tirage 3x8-12, curl 2x10-15, triceps 2x10-15"),
  loA: day("Lower A", "Bas du corps A", "squat 3x6-10, rdl 3x8-12, presse 3x10-15, legcurl 3x10-15, calf 3x10-15, plank 3x30-60"),
  upB: day("Upper B", "Haut du corps B", "incline-db 3x8-12, tirage 3x8-12, militaire 3x6-10, db-row 3x8-12, lateral 3x12-15, hammer 2x10-15"),
  loB: day("Lower B", "Bas du corps B", "souleve 3x5, lunge 3x8-12, leg-ext 3x10-15, hip-thrust 3x8-12, seated-calf 3x12-20, leg-raise 3x8-15"),
  bwA: day("Bodyweight A", "Poids du corps A", "bw-squat 3x12-20, pushup 3x8-15, inverted-row 3x6-12, glute-bridge 3x12-20, plank 3x30-60"),
  bwB: day("Bodyweight B", "Poids du corps B", "bw-lunge 3x10-15, pike-pushup 3x5-10, chinup 3x3-8, back-ext 3x10-15, leg-raise 3x8-15"),
  bwC: day("Bodyweight C", "Poids du corps C", "jump-squat 3x8-12, diamond-pushup 3x6-12, inverted-row 3x6-12, glute-bridge 3x12-20, mountain-climber 3x20-30"),
  usA: day("Upper strength", "Haut du corps force", "couche 4x3-5, barbell-row 4x4-6, militaire 3x5-8, pullup 3x5-8, skull 3x8-12"),
  lsA: day("Lower strength", "Bas du corps force", "squat 4x3-5, rdl 3x6-8, presse 3x8-10, legcurl 3x8-12, calf 3x8-12"),
  usB: day("Upper strength B", "Haut du corps force B", "militaire 4x3-5, chinup 4x4-6, incline-bench 3x5-8, db-row 3x6-10, barbell-curl 3x8-12"),
  lsB: day("Lower strength B", "Bas du corps force B", "souleve 4x3-5, front-squat 3x5-8, lunge 3x8-10, back-ext 3x10-15, ab-wheel 3x8-12"),
  nbA: day("Workout A", "Séance A", "squat 3x5, couche 3x5, souleve 1x5"),
  nbB: day("Workout B", "Séance B", "squat 3x5, militaire 3x5, barbell-row 3x5"),
  nbC: day("Workout C", "Séance C", "squat 3x5, couche 3x5, chinup 3x5-10"),
  pbUp: day("Upper power", "Haut du corps puissance", "couche 4x3-5, barbell-row 4x4-6, militaire 3x6-8, tirage 3x8-12, skull 3x10-12, barbell-curl 3x10-12"),
  pbLo: day("Lower power", "Bas du corps puissance", "squat 4x3-5, souleve 3x3-5, presse 3x8-12, legcurl 3x10-12, calf 4x10-15"),
  hyUp: day("Upper volume", "Haut du corps volume", "incline-db 4x8-12, rowing 4x8-12, pec-fly 3x12-15, lateral 4x12-15, hammer 3x10-15, overhead-ext 3x10-15"),
  hyLo: day("Lower volume", "Bas du corps volume", "front-squat 3x6-10, rdl 3x8-12, leg-ext 3x12-15, legcurl 3x12-15, hip-thrust 3x8-12, seated-calf 3x12-20"),
  pbS: day("Squat day", "Jour squat", "squat 5x3-5, presse 3x8-12, leg-ext 3x12-15, calf 4x10-15, ab-wheel 3x8-12"),
  pbB: day("Bench day", "Jour développé couché", "couche 5x3-5, incline-db 3x8-12, militaire 3x6-10, triceps 3x10-15, lateral 3x12-15"),
  pbD: day("Deadlift day", "Jour soulevé de terre", "souleve 5x2-4, barbell-row 4x6-8, tirage 3x8-12, face-pull 3x12-15, barbell-curl 3x8-12"),
  push: day("Push", "Poussée", "couche 4x6-10, militaire 3x6-10, incline-db 3x8-12, lateral 3x12-15, triceps 3x10-15, overhead-ext 2x10-15"),
  pull: day("Pull", "Tirage", "barbell-row 4x6-10, tirage 3x8-12, rowing 3x8-12, face-pull 3x12-15, barbell-curl 3x8-12, hammer 2x10-15"),
  legs: day("Legs", "Jambes", "squat 4x6-10, rdl 3x8-12, presse 3x10-15, legcurl 3x10-15, calf 4x10-15, leg-raise 3x8-15"),
  push2: day("Push B", "Poussée B", "militaire 4x6-10, incline-bench 3x6-10, cable-fly 3x12-15, cable-lateral 3x12-15, skull 3x8-12, dips 2x8-12"),
  pull2: day("Pull B", "Tirage B", "pullup 4x5-10, db-row 3x8-12, cable-pullover 3x12-15, rear-fly 3x12-15, incline-curl 3x10-15, shrug 3x10-15"),
  legs2: day("Legs B", "Jambes B", "souleve 3x4-6, front-squat 3x6-10, lunge 3x8-12, leg-ext 3x12-15, seated-calf 4x12-20, crunch 3x10-15"),
  chest: day("Chest", "Pectoraux", "couche 4x6-10, incline-db 4x8-12, chest-press 3x10-12, cable-fly 3x12-15, dips 3x8-12"),
  chest2: day("Chest B", "Pectoraux B", "incline-bench 4x6-10, db-bench 3x8-12, pec-fly 3x12-15, pushup 2x10-20, lateral 3x12-15, triceps 3x10-15"),
  back: day("Back", "Dos", "souleve 3x4-6, pullup 4x6-10, barbell-row 4x6-10, rowing 3x8-12, cable-pullover 3x12-15"),
  width: day("Back width", "Dos largeur", "pullup 4x6-10, tirage 3x8-12, cable-pullover 3x12-15, db-row 3x8-12, barbell-curl 3x8-12"),
  thick: day("Back thickness", "Dos épaisseur", "souleve 3x4-6, barbell-row 4x6-10, tbar-row 3x8-12, chest-row 3x8-12, shrug 3x10-15, face-pull 3x12-15"),
  shoulders: day("Shoulders", "Épaules", "militaire 4x6-10, lateral 4x12-15, rear-fly 4x12-15, arnold-press 3x8-12, shrug 3x10-15"),
  shoulders2: day("Shoulders B", "Épaules B", "db-press 4x8-12, cable-lateral 4x12-15, rear-db 3x12-15, upright-row 3x10-12, face-pull 3x12-15"),
  arms: day("Arms", "Bras", "barbell-curl 4x8-12, skull 4x8-12, hammer 3x10-15, triceps 3x10-15, preacher 3x10-15, overhead-ext 3x10-15"),
  arms2: day("Arms B", "Bras B", "cable-curl 4x10-15, close-bench 4x6-10, preacher 3x10-12, overhead-ext 3x10-15, hammer 3x10-15, bench-dip 2x10-15"),
  cb: day("Chest and back", "Pectoraux et dos", "couche 4x6-10, pullup 4x6-10, incline-db 3x8-12, barbell-row 3x6-10, cable-fly 3x12-15, cable-pullover 3x12-15"),
  cb2: day("Chest and back B", "Pectoraux et dos B", "incline-bench 4x6-10, tirage 4x8-12, db-bench 3x8-12, rowing 3x8-12, pec-fly 3x12-15, db-row 3x8-12"),
  sa: day("Shoulders and arms", "Épaules et bras", "militaire 4x6-10, lateral 3x12-15, barbell-curl 3x8-12, skull 3x8-12, rear-fly 3x12-15, hammer 2x10-15"),
  sa2: day("Shoulders and arms B", "Épaules et bras B", "arnold-press 4x8-12, cable-lateral 3x12-15, incline-curl 3x10-15, overhead-ext 3x10-15, face-pull 3x12-15, preacher 2x10-15"),
  ae1: day("Chest and shoulders", "Pectoraux et épaules", "incline-db 4x8-12, db-press 3x8-12, cable-fly 3x12-15, lateral 4x12-15, rear-fly 3x12-15"),
  ae2: day("Back and traps", "Dos et trapèzes", "pullup 4x6-10, rowing 3x8-12, cable-pullover 3x12-15, face-pull 3x12-15, shrug 3x10-15"),
  ae4: day("Arms and abs", "Bras et abdominaux", "barbell-curl 3x8-12, skull 3x8-12, incline-curl 3x10-15, triceps 3x10-15, leg-raise 3x8-15, crunch 3x10-15"),
  vt1: day("Shoulders and back width", "Épaules et largeur du dos", "militaire 4x6-10, pullup 4x6-10, lateral 4x12-15, tirage 3x8-12, cable-pullover 3x12-15"),
  vt2: day("Chest and arms", "Pectoraux et bras", "incline-bench 4x6-10, db-bench 3x8-12, cable-fly 3x12-15, barbell-curl 3x8-12, triceps 3x10-15"),
  vt4: day("Back and rear delts", "Dos et arrière d'épaules", "barbell-row 4x6-10, rowing 3x8-12, rear-fly 4x12-15, face-pull 3x12-15, hammer 3x10-15"),
  vt5: day("Shoulders and abs", "Épaules et abdominaux", "db-press 4x8-12, cable-lateral 4x12-15, upright-row 3x10-12, leg-raise 3x8-15, crunch 3x10-15"),
  gl1: day("Glutes and hamstrings", "Fessiers et ischios", "hip-thrust 4x8-12, rdl 3x8-12, split-squat 3x8-12, abductor 3x15-20, kickback 3x12-15"),
  gl2: day("Quads and glutes", "Cuisses et fessiers", "squat 4x6-10, presse 3x10-15, legcurl 3x10-15, lunge 3x10-12, calf 3x12-15"),
  gl3: day("Glutes volume", "Fessiers volume", "hip-thrust 3x10-15, step-up 3x10-12, pull-through 3x12-15, abductor 3x15-20, glute-bridge 3x12-20"),
  upF: day("Upper body", "Haut du corps", "tirage 3x8-12, db-press 3x8-12, rowing 3x8-12, pushup 3x8-15, face-pull 2x12-15"),
  wl1: day("Lower A", "Bas du corps A", "squat 4x6-10, rdl 3x8-12, hip-thrust 3x8-12, leg-ext 3x12-15, abductor 3x15-20"),
  wl2: day("Lower B", "Bas du corps B", "hip-thrust 4x8-12, split-squat 3x8-12, legcurl 3x10-15, kickback 3x12-15, calf 3x12-15"),
  wl3: day("Full body", "Corps entier", "goblet 3x10-12, db-row 3x8-12, db-press 3x8-12, pull-through 3x12-15, plank 3x30-60"),
  al1: day("Leg strength", "Force des jambes", "squat 4x4-6, rdl 3x6-8, split-squat 3x6-10, calf 3x8-12"),
  al2: day("Power", "Puissance", "power-clean 4x3, box-jump 4x5, front-squat 3x5-8, kb-swing 3x12-15, leg-raise 3x8-15"),
  al3: day("Posterior chain", "Chaîne postérieure", "souleve 3x3-5, step-up 3x8-10, legcurl 3x8-12, jump-squat 3x6-8, ab-wheel 3x8-12"),
  hd1: day("Upper A", "Haut du corps A", "db-floor 3x8-12, db-row 3x8-12, db-press 3x8-12, curl 3x10-15, db-triceps 3x10-15"),
  hd2: day("Lower A", "Bas du corps A", "goblet 4x8-12, db-rdl 3x8-12, lunge 3x8-12, glute-bridge 3x12-20, calf-raise 3x12-20"),
  hd3: day("Upper B", "Haut du corps B", "pushup 3x8-15, db-row 3x8-12, arnold-press 3x8-12, lateral 3x12-15, hammer 3x10-15, db-triceps 3x10-15"),
  hd4: day("Lower B", "Bas du corps B", "split-squat 3x8-12, db-rdl 3x8-12, step-up 3x10-12, russian-twist 3x15-20, plank 3x30-60"),
  hb1: day("Upper A", "Haut du corps A", "db-bench 4x8-12, db-row 4x8-12, db-press 3x8-12, incline-curl 3x10-15, db-triceps 3x10-15"),
  hb3: day("Upper B", "Haut du corps B", "incline-db 4x8-12, db-row 3x8-12, rear-db 3x12-15, lateral 3x12-15, curl 3x10-15, skull 3x8-12"),
  hb4: day("Lower B", "Bas du corps B", "split-squat 3x8-12, hip-thrust 3x8-12, step-up 3x10-12, russian-twist 3x15-20, plank 3x30-60"),
  bd1: day("Upper A", "Haut du corps A", "band-press 3x12-20, band-row 3x12-20, band-ohp 3x10-15, band-pull-apart 3x15-20, band-curl 3x12-20, band-pushdown 3x12-20"),
  bd2: day("Lower A", "Bas du corps A", "band-squat 4x12-20, band-rdl 3x12-20, bw-lunge 3x10-15, glute-bridge 3x12-20, plank 3x30-60"),
  bd3: day("Upper B", "Haut du corps B", "pushup 3x8-15, band-row 3x12-20, band-lateral 3x12-20, band-face-pull 3x15-20, band-curl 3x12-20, band-pushdown 3x12-20"),
  bd4: day("Lower B", "Bas du corps B", "band-squat 3x12-20, band-rdl 3x12-20, bw-squat 3x12-20, leg-raise 3x8-15, mountain-climber 3x20-30"),
  ca1: day("Pull", "Tirage", "pullup 5x3-8, inverted-row 4x6-12, chinup 3x3-8, hollow 3x20-40"),
  ca2: day("Push", "Poussée", "dips 4x5-10, pushup 4x8-15, pike-pushup 4x5-10, diamond-pushup 3x6-12, plank 3x30-60"),
  ca3: day("Legs", "Jambes", "bw-squat 4x12-20, bw-lunge 4x10-15, jump-squat 3x8-12, glute-bridge 3x12-20, calf-raise 3x12-20"),
  ca4: day("Holds and control", "Tenues et contrôle", "pullup 3x3-8, dips 3x5-10, l-sit 4x10-20, leg-raise 3x8-15, pike-pushup 3x5-10"),
  circuit: day("Conditioning circuit", "Circuit de conditionnement", "kb-swing 4x15-20, burpee 4x8-12, thruster 4x10-12, mountain-climber 4x20-30, plank 3x30-60"),
  easy: cardio("Easy cardio", "Cardio facile", 35, "Walk, bike or row at a pace where you can still talk.", "Marche, vélo ou rameur à une allure où tu peux encore parler."),
  intervals: cardio("Intervals", "Fractionné", 20, "Warm up 5 min, then 8 rounds: 30 s hard, 90 s easy.", "5 min d'échauffement, puis 8 tours : 30 s fort, 90 s doucement."),
};

type Row = [id: string, en: string, fr: string, level: ProgramLevel, group: ProgramGroup, days: ProgramDay[]];

const ROWS: Row[] = [
  ["aesthetic-split", "Aesthetic Split", "Split esthétique", "intermediate", "muscle", [D.ae1, D.ae2, D.legs, D.ae4]],
  ["full-body-beginner", "Full Body Beginner (3x/week)", "Corps entier débutant (3×/semaine)", "beginner", "start", [D.fbA, D.fbB, D.fbC]],
  ["minimalist-full-body", "Minimalist Full Body (2-3 Day)", "Corps entier minimaliste (2-3 jours)", "beginner", "start", [D.minA, D.minB, D.minC]],
  ["upper-lower-beginner", "Upper / Lower Beginner (4x/week)", "Haut / Bas débutant (4×/semaine)", "beginner", "start", [D.upA, D.loA, D.upB, D.loB]],
  ["bodyweight-beginner", "Bodyweight Beginner", "Poids du corps débutant", "beginner", "home", [D.bwA, D.bwB, D.bwC]],
  ["upper-lower-strength", "Upper / Lower Strength Focus (4x/week)", "Haut / Bas orienté force (4×/semaine)", "intermediate", "strength", [D.usA, D.lsA, D.usB, D.lsB]],
  ["novice-barbell", "Novice Barbell Strength", "Force à la barre pour novice", "beginner", "strength", [D.nbA, D.nbB, D.nbC]],
  ["powerbuilding-4", "Powerbuilding 4-Day", "Powerbuilding 4 jours", "intermediate", "strength", [D.pbUp, D.pbLo, D.hyUp, D.hyLo]],
  ["powerbuilding-5", "Powerbuilding 5-Day", "Powerbuilding 5 jours", "advanced", "strength", [D.pbS, D.pbB, D.pbD, D.hyUp, D.hyLo]],
  ["pure-hypertrophy-5", "Pure Hypertrophy 5-Day", "Hypertrophie pure 5 jours", "intermediate", "muscle", [D.hyUp, D.hyLo, D.push2, D.pull2, D.legs2]],
  ["ppl-moderate", "Push / Pull / Legs Moderate (5x/week)", "Poussée / Tirage / Jambes modéré (5×/semaine)", "intermediate", "muscle", [D.push, D.pull, D.legs, D.push2, D.pull2]],
  ["ppl-classic", "Push / Pull / Legs Classic (6x/week)", "Poussée / Tirage / Jambes classique (6×/semaine)", "advanced", "muscle", [D.push, D.pull, D.legs, D.push2, D.pull2, D.legs2]],
  ["bro-split", "Bro Split (5x/week)", "Bro split (5×/semaine)", "intermediate", "muscle", [D.chest, D.back, D.shoulders, D.legs, D.arms]],
  ["arnold-split", "Arnold Split (6x/week)", "Split Arnold (6×/semaine)", "advanced", "muscle", [D.cb, D.sa, D.legs, D.cb2, D.sa2, D.legs2]],
  ["v-taper", "Men's Aesthetic V-Taper Program", "Programme esthétique en V pour homme", "intermediate", "muscle", [D.vt1, D.vt2, D.legs, D.vt4, D.vt5]],
  ["lean-recomp", "Lean Physique Recomp Program", "Programme recomposition physique sec", "intermediate", "conditioning", [D.push, D.pull, D.legs, D.fbC, D.easy]],
  ["upper-bias", "Upper Body Bias Program", "Programme priorité haut du corps", "intermediate", "focus", [D.upA, D.loA, D.push2, D.pull2]],
  ["glute-legs", "Glute & Legs Focus (4-5x/week)", "Priorité fessiers et jambes (4-5×/semaine)", "intermediate", "focus", [D.gl1, D.upF, D.gl2, D.gl3]],
  ["womens-lower", "Women's Lower Body Focus", "Priorité bas du corps pour femme", "beginner", "focus", [D.wl1, D.upF, D.wl2, D.wl3]],
  ["athletic-legs", "Athletic Legs Program", "Programme jambes athlétiques", "intermediate", "focus", [D.al1, D.upA, D.al2, D.al3]],
  ["arm-block", "Arm Specialization Block", "Bloc spécialisation bras", "intermediate", "focus", [D.arms, D.push, D.pull, D.legs, D.arms2]],
  ["chest-block", "Chest Specialization Block", "Bloc spécialisation pectoraux", "intermediate", "focus", [D.chest, D.pull, D.legs, D.chest2, D.sa]],
  ["back-block", "Back Width + Thickness Block", "Bloc dos largeur + épaisseur", "intermediate", "focus", [D.width, D.push, D.legs, D.thick, D.sa]],
  ["shoulder-block", "Shoulder Specialization Block", "Bloc spécialisation épaules", "intermediate", "focus", [D.shoulders, D.pull, D.legs, D.shoulders2, D.vt2]],
  ["home-dumbbell", "Home Dumbbell Only Program", "Programme maison haltères seuls", "beginner", "home", [D.hd1, D.hd2, D.hd3, D.hd4]],
  ["home-dumbbell-bench", "Home Dumbbell + Bench Program", "Programme maison haltères + banc", "beginner", "home", [D.hb1, D.hd2, D.hb3, D.hb4]],
  ["band-only", "Resistance Band Only Program", "Programme élastiques seuls", "beginner", "home", [D.bd1, D.bd2, D.bd3, D.bd4]],
  ["calisthenics-base", "Calisthenics Strength Base", "Base de force en callisthénie", "intermediate", "home", [D.ca1, D.ca2, D.ca3, D.ca4]],
  ["fat-loss-hybrid", "Fat Loss Conditioning + Lifting Hybrid", "Hybride perte de gras : conditionnement + musculation", "intermediate", "conditioning", [D.fbA, D.intervals, D.fbB, D.easy, D.circuit]],
  ["interference-aware", "Interference-Aware Fat Loss / Recomp", "Perte de gras / recomposition sans interférence", "intermediate", "conditioning", [D.upA, D.loA, D.easy, D.upB, D.loB]],
  ["lift-3-cardio-2", "3-Day Lift + 2-Day Cardio Plan", "Plan 3 jours musculation + 2 jours cardio", "beginner", "conditioning", [D.fbA, D.easy, D.fbB, D.intervals, D.fbC]],
  ["athletic-conditioning", "Athletic Conditioning Program", "Programme conditionnement athlétique", "intermediate", "conditioning", [D.al2, D.circuit, D.upA, D.intervals, D.al1]],
];

export const PROGRAMS: Program[] = ROWS.map(([id, en, fr, level, group, days]) => ({ id, name: { en, fr }, level, group, days }));

export const PROGRAM_GROUPS: ProgramGroup[] = ["start", "strength", "muscle", "focus", "home", "conditioning"];

export const programById = (id: string | undefined): Program | undefined => PROGRAMS.find((p) => p.id === id);

/** The day that follows `at` in a rotation of `count` days; a stored index out of range starts again at the first day. */
export function dayAfter(at: number, count: number): number {
  if (count <= 0) return 0;
  return Number.isInteger(at) && at >= 0 && at < count ? (at + 1) % count : 0;
}

/** The day to do now: the stored index when it is a day of the rotation, the first day otherwise. */
export function currentDay(at: number, count: number): number {
  return Number.isInteger(at) && at >= 0 && at < count ? at : 0;
}
