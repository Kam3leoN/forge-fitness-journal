import { describe, expect, test } from "bun:test";

import { toCSV } from "./exportData";
import { nextOverload } from "./overload";
import { bestTonnageAtReps, computeRecords, density, detectNewRecords, estimate1RM, tonnage } from "./pr";
import { adaptiveRest } from "./rest";
import { historyItems, sessionOrder } from "../stats";
import { nextOccurrence, sleepDuration, suggestNextSession, usualSlots } from "./time";

describe("moteur de PR", () => {
  test("1RM estimé (Epley)", () => {
    expect(estimate1RM(100, 1)).toBe(100);
    expect(estimate1RM(100, 10)).toBe(133.3);
    expect(estimate1RM(80, 5)).toBe(93.3);
    expect(estimate1RM(0, 5)).toBe(0);
  });

  test("tonnage = somme charge × reps", () => {
    expect(tonnage([{ reps: 10, weightKg: 60 }, { reps: 8, weightKg: 65 }])).toBe(1120);
    expect(tonnage([])).toBe(0);
  });

  test("meilleur tonnage sur X reps", () => {
    const sets = [
      { reps: 8, weightKg: 60 },
      { reps: 8, weightKg: 70 },
      { reps: 10, weightKg: 90 },
    ];
    expect(bestTonnageAtReps(sets, 8)).toEqual({ weightKg: 70, tonnageKg: 560 });
    expect(bestTonnageAtReps(sets, 5)).toBeNull();
  });

  test("densité volume/minute", () => {
    expect(density(3000, 60)).toBe(50);
    expect(density(3000, 0)).toBe(0);
  });

  test("records battus", () => {
    const old = [{ durationMin: 20, sets: [{ reps: 8, weightKg: 60 }, { reps: 8, weightKg: 60 }] }];
    const now = { durationMin: 20, sets: [{ reps: 8, weightKg: 62.5 }, { reps: 8, weightKg: 62.5 }] };
    const kinds = detectNewRecords(old, now).map((r) => r.kind);
    expect(kinds).toEqual(["1rm", "reps", "tonnage", "densite"]);
    expect(detectNewRecords([], now)).toEqual([]);
    expect(detectNewRecords(old, old[0])).toEqual([]);
    expect(computeRecords(old).bestSessionTonnage).toBe(960);
  });
});

describe("surcharge progressive", () => {
  const rule = { repMin: 8, repMax: 12, incrementKg: 2.5 };
  test("toutes les séries au maximum → on charge", () => {
    expect(nextOverload([{ reps: 12, weightKg: 60 }, { reps: 12, weightKg: 60 }], rule)).toEqual({
      weightKg: 62.5,
      reps: 8,
      reason: "charge",
    });
  });
  test("dans la fourchette → une répétition de plus", () => {
    expect(nextOverload([{ reps: 10, weightKg: 60 }, { reps: 9, weightKg: 60 }], rule)).toEqual({
      weightKg: 60,
      reps: 10,
      reason: "reps",
    });
  });
  test("sous la fourchette → on allège", () => {
    expect(nextOverload([{ reps: 6, weightKg: 60 }], rule)).toEqual({ weightKg: 57.5, reps: 8, reason: "allegement" });
  });
  test("les séries d'échauffement plus légères sont ignorées", () => {
    expect(nextOverload([{ reps: 15, weightKg: 30 }, { reps: 12, weightKg: 60 }], rule)?.weightKg).toBe(62.5);
  });
  test("sans historique", () => {
    expect(nextOverload([], rule)).toBeNull();
  });
});

describe("repos adaptatif", () => {
  test("le repos suit l'intensité", () => {
    expect(adaptiveRest({ reps: 5, setNumber: 1 })).toBe(180);
    expect(adaptiveRest({ reps: 10, setNumber: 1 })).toBe(90);
    expect(adaptiveRest({ reps: 15, setNumber: 1 })).toBe(60);
  });
  test("fatigue, série ratée et manque de sommeil rallongent le repos", () => {
    expect(adaptiveRest({ reps: 10, setNumber: 5 })).toBe(120);
    expect(adaptiveRest({ reps: 10, setNumber: 1, missedTarget: true })).toBe(120);
    expect(adaptiveRest({ reps: 10, setNumber: 1, sleepHours: 5 })).toBe(110);
  });
  test("le réglage de l'exercice remplace la base, dans les bornes", () => {
    expect(adaptiveRest({ reps: 10, setNumber: 1, baseSec: 120 })).toBe(120);
    expect(adaptiveRest({ reps: 10, setNumber: 1, baseSec: 10 })).toBe(45);
    expect(adaptiveRest({ reps: 3, setNumber: 12, baseSec: 280 })).toBe(300);
  });
});

describe("sommeil et créneaux", () => {
  test("temps de sommeil total, lever le lendemain", () => {
    expect(sleepDuration("23:15", "07:00")).toBe(465);
    expect(sleepDuration("01:00", "08:30")).toBe(450);
    expect(sleepDuration("abc", "07:00")).toBe(0);
  });
  test("créneau habituel et prochaine séance", () => {
    // Lundis et mercredis à 18:30 ; un samedi isolé.
    const starts = [
      new Date(2026, 10, 30, 18, 32),
      new Date(2026, 11, 7, 18, 28),
      new Date(2026, 11, 14, 18, 30),
      new Date(2026, 11, 2, 18, 30),
      new Date(2026, 11, 9, 18, 35),
      new Date(2026, 11, 12, 10, 0),
    ];
    const slots = usualSlots(starts);
    expect(slots[0]).toEqual({ weekday: 1, minutes: 1110, count: 3 });
    // Dimanche 20 décembre 2026, 21:00 → lundi 21 à 18:30.
    const next = suggestNextSession(starts, new Date(2026, 11, 20, 21, 0));
    expect(next).toEqual(new Date(2026, 11, 21, 18, 30));
    // Un créneau déjà passé aujourd'hui tombe la semaine suivante.
    expect(nextOccurrence({ weekday: 0, minutes: 600 }, new Date(2026, 11, 20, 21, 0))).toEqual(
      new Date(2026, 11, 27, 10, 0),
    );
    expect(suggestNextSession([], new Date())).toBeNull();
  });
});

describe("export CSV", () => {
  test("échappe virgules, guillemets et retours à la ligne", () => {
    expect(toCSV([{ a: "x,y", b: 'dit "ok"', c: null }, { a: 1, b: "l1\nl2", c: 2.5 }])).toBe(
      'a,b,c\n"x,y","dit ""ok""",\n1,"l1\nl2",2.5\n',
    );
  });
});

describe("historique", () => {
  const exercises = [{ id: "a", name: "Squat", muscle: "Cuisses" }, { id: "b", name: "Presse", muscle: "Cuisses" }] as never;
  const set = (id: string, sessionId: string, exerciseId: string, doneAt: string) => ({ id, sessionId, exerciseId, reps: 10, weightKg: 100, doneAt, restSec: 0 });
  test("total par mois, séances en cours exclues", () => {
    const sessions = [
      { id: "s1", startedAt: "2026-11-10T18:00:00.000Z", endedAt: "2026-11-10T19:00:00.000Z", note: "" },
      { id: "s2", startedAt: "2026-12-02T18:00:00.000Z", endedAt: "2026-12-02T18:30:00.000Z", note: "" },
      { id: "s3", startedAt: "2026-12-04T18:00:00.000Z", endedAt: "2026-12-04T18:30:00.000Z", note: "" },
      { id: "s4", startedAt: "2026-12-06T18:00:00.000Z", endedAt: null, note: "" },
    ];
    const sets = [
      set("1", "s1", "a", "2026-11-10T18:10:00.000Z"),
      set("2", "s2", "a", "2026-12-02T18:10:00.000Z"),
      set("3", "s3", "a", "2026-12-04T18:10:00.000Z"),
      set("4", "s3", "b", "2026-12-04T18:15:00.000Z"),
      set("5", "s4", "a", "2026-12-06T18:10:00.000Z"),
    ];
    const items = historyItems({ sessions, sets, exercises }, new Date("2026-12-20T12:00:00.000Z"));
    expect(items.map((i) => i.key)).toEqual(["2026-11", "s3", "s2", "2026-10", "s1"]);
    expect(items[0]).toMatchObject({ type: "month", count: 2, kg: 3000 });
    expect(items[1]).toMatchObject({ kg: 2000, setCount: 2, minutes: 30, muscles: ["Cuisses"], names: ["Squat", "Presse"] });
    expect(items[3]).toMatchObject({ count: 1, kg: 1000 });
  });
  test("un exercice garde sa place quand on y note une série", () => {
    const sets = [set("1", "s", "a", "t1"), set("2", "s", "c", "t2")];
    expect(sessionOrder(sets, ["b", "c"])).toEqual(["a", "b", "c"]);
  });
});

import { heartSummary, zoneOf } from "./heart";
import { platesPerSide } from "./plates";
import { readPrefs } from "./prefs";
import { matchExercise, parseScan } from "./scan";
import { codeHash, sha256 } from "./sha256";
import { fromKg, stepFor, toKg } from "./units";
import { countInWeek, firstWeekday, startOfWeek, weekDays } from "./week";

describe("units", () => {
  test("pounds are shown to one decimal and come back as the same kilos", () => {
    expect(fromKg(100, "lb")).toBe(220.5);
    expect(fromKg(toKg(135, "lb"), "lb")).toBe(135);
    expect(toKg(62.5, "kg")).toBe(62.5);
  });
  test("the stepper moves by a usual plate step in pounds", () => {
    expect(stepFor(2.5, "kg")).toBe(2.5);
    expect(stepFor(2.5, "lb")).toBe(5);
    expect(stepFor(10, "lb")).toBe(10);
  });
});

describe("week", () => {
  const tuesday = new Date(2026, 11, 22, 13, 0);
  test("auto follows the phone's region, Mon and Sun force the day", () => {
    expect(firstWeekday("auto", "fr-FR")).toBe(1);
    expect(firstWeekday("auto", "en-US")).toBe(0);
    expect(firstWeekday("mon", "en-US")).toBe(1);
    expect(firstWeekday("sun", "fr-FR")).toBe(0);
  });
  test("the week starts on the chosen day", () => {
    expect(startOfWeek(tuesday, 1).getDate()).toBe(21);
    expect(startOfWeek(tuesday, 0).getDate()).toBe(20);
    expect(weekDays(tuesday, 1).map((d) => d.getDate())).toEqual([21, 22, 23, 24, 25, 26, 27]);
  });
  test("the weekly goal counts only this week's sessions", () => {
    const starts = [new Date(2026, 11, 20, 18), new Date(2026, 11, 21, 18), new Date(2026, 11, 22, 8)];
    expect(countInWeek(starts, tuesday, 1)).toBe(2);
    expect(countInWeek(starts, tuesday, 0)).toBe(3);
  });
});

describe("plates", () => {
  test("heaviest plates first, per side", () => {
    expect(platesPerSide(100, 20, [25, 20, 15, 10, 5, 2.5, 1.25])).toEqual({ perSide: [25, 15], missing: 0 });
    expect(platesPerSide(62.5, 20, [20, 10, 5, 2.5, 1.25])).toEqual({ perSide: [20, 1.25], missing: 0 });
  });
  test("only the available plates are used, and the gap is reported", () => {
    expect(platesPerSide(63, 20, [20, 10])).toEqual({ perSide: [20], missing: 3 });
    expect(platesPerSide(15, 20, [20])).toBeNull();
  });
});

describe("heart rate", () => {
  test("zones go by share of the maximum heart rate", () => {
    expect([100, 120, 140, 160, 180].map((bpm) => zoneOf(bpm, 190))).toEqual([0, 1, 2, 3, 4]);
  });
  test("average, maximum and time in zones", () => {
    const summary = heartSummary([{ at: 0, bpm: 100 }, { at: 30000, bpm: 140 }, { at: 60000, bpm: 180 }], 190);
    expect(summary).toEqual({ avg: 140, max: 180, zoneSec: [30, 0, 30, 0, 1] });
    expect(heartSummary([], 190)).toBeNull();
  });
});

describe("lock code", () => {
  test("SHA-256 matches the published vectors", () => {
    expect(sha256("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(sha256("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  });
  test("the same code under another salt gives another hash", () => {
    expect(codeHash("1234", "a")).not.toBe(codeHash("1234", "b"));
    expect(codeHash("1234", "a")).toBe(codeHash("1234", "a"));
  });
});

describe("options", () => {
  test("English by default, French on a French phone, and the choice wins", () => {
    expect(readPrefs([], "de-DE").lang).toBe("en");
    expect(readPrefs([], "fr-FR").lang).toBe("fr");
    expect(readPrefs([{ id: "lang", value: "en" }], "fr-FR").lang).toBe("en");
  });
  test("defaults: kilos, kilometres, three sessions a week, 190 bpm", () => {
    expect(readPrefs([], "fr-FR")).toMatchObject({ weightUnit: "kg", distanceUnit: "km", weeklyGoal: 3, haptics: true, rpe: false, maxHr: 190, weekStart: "auto" });
    expect(readPrefs([], "en-US")).toMatchObject({ weightUnit: "lb", distanceUnit: "mi" });
  });
  test("stored options are read back", () => {
    const prefs = readPrefs([{ id: "weeklyGoal", value: "5" }, { id: "haptics", value: "0" }, { id: "platesKg", value: "10,20,5" }, { id: "weekStart", value: "sun" }], "fr-FR");
    expect(prefs).toMatchObject({ weeklyGoal: 5, haptics: false, platesKg: [20, 10, 5], weekStart: "sun" });
  });
});

describe("sheet scanner", () => {
  test("reads the provider's JSON, fenced or not", () => {
    const text = 'Here you go:\n```json\n{"exercises":[{"name":" Bench press ","sets":3,"reps":"8-12","restSec":90},{"name":"Squat","sets":"5","reps":5},{"name":""}]}\n```';
    expect(parseScan(text)).toEqual([
      { name: "Bench press", sets: 3, repMin: 8, repMax: 12, restSec: 90 },
      { name: "Squat", sets: 5, repMin: 5, repMax: 5, restSec: 0 },
    ]);
    expect(parseScan("sorry, no sheet here")).toEqual([]);
  });
  test("a scanned name finds the exercise already in the list", () => {
    const list = [{ id: "a", name: "Développé couché" }, { id: "b", name: "Squat barre" }];
    expect(matchExercise("developpe couche", list)).toBe("a");
    expect(matchExercise("Squat barre guidée", list)).toBe("b");
    expect(matchExercise("Curl", list)).toBeNull();
  });
});

import { bmi, bmiBand, idealWeight, toHealthy } from "./bmi";
import { newNights, newWeights, nightOf, nightsByDay } from "./health";
import { chosenModel, fitsMemory, isModelUrl, MODELS } from "./models";
import { addPlate, editPlate, removePlate, togglePlate } from "./plates";
import { percentTable } from "./pr";
import { buildPalette, channels, contrastRatio, DEFAULT_SEED } from "./scheme";

describe("plates the user manages", () => {
  const set = { all: [20, 10, 5], available: [20, 5] };
  test("a plate the gym adds joins the set and is usable at once", () => {
    expect(addPlate(set, 1.3)).toEqual({ all: [20, 10, 5, 1.3], available: [20, 5, 1.3] });
    expect(addPlate(set, 10).all).toEqual([20, 10, 5]);
    expect(addPlate(set, 0)).toEqual(set);
  });
  test("a plate that disappeared leaves the set and the calculator", () => {
    expect(removePlate(set, 20)).toEqual({ all: [10, 5], available: [5] });
  });
  test("a corrected weight keeps its place in use", () => {
    expect(editPlate(set, 5, 1.25)).toEqual({ all: [20, 10, 1.25], available: [20, 1.25] });
    expect(togglePlate(set, 10).available).toEqual([20, 10, 5]);
    expect(togglePlate(set, 20).available).toEqual([5]);
  });
});

describe("body mass index", () => {
  test("80 kg at 180 cm is 24.7, in the healthy band", () => {
    expect(Math.round((bmi(80, 180) ?? 0) * 10) / 10).toBe(24.7);
    expect(bmiBand(24.7)).toBe("healthy");
    expect(bmiBand(18.4)).toBe("under");
    expect(bmiBand(25)).toBe("over");
    expect(bmiBand(30)).toBe("obese");
    expect(bmi(80, 0)).toBeNull();
  });
  test("the healthy range at 180 cm is 59.9 to 81 kg, ideal 71.3", () => {
    expect(idealWeight(180, "H")).toEqual({ minKg: 59.9, maxKg: 81, idealKg: 71.3, lorentzKg: 72.5 });
    expect(idealWeight(165, "F")?.lorentzKg).toBe(59);
    expect(toHealthy(90, 180)).toBe(-9);
    expect(toHealthy(55, 180)).toBe(4.9);
    expect(toHealthy(70, 180)).toBe(0);
  });
});

describe("nights and weight from a watch", () => {
  const iso = (d: number, h: number, m = 0) => new Date(2026, 0, d, h, m).toISOString();
  test("a night belongs to its wake-up day and leaves out the time awake", () => {
    const night = nightOf({
      start: iso(4, 23, 10),
      end: iso(5, 7, 0),
      stages: [
        { start: iso(4, 23, 10), end: iso(5, 2, 10), stage: 4 },
        { start: iso(5, 2, 10), end: iso(5, 2, 40), stage: 1 },
        { start: iso(5, 2, 40), end: iso(5, 5, 0), stage: 5 },
        { start: iso(5, 5, 0), end: iso(5, 7, 0), stage: 6 },
      ],
    });
    expect(night).toEqual({ date: "2026-01-05", bedTime: "23:10", wakeTime: "07:00", totalMin: 440, lightMin: 180, deepMin: 140, remMin: 120, awakeMin: 30 });
    expect(nightOf({ start: iso(4, 23, 0), end: iso(5, 6, 30) }).totalMin).toBe(450);
  });
  test("the longest sleep of a day is the night, and a typed night is never replaced", () => {
    const nights = nightsByDay([{ start: iso(5, 14, 0), end: iso(5, 15, 30) }, { start: iso(4, 23, 0), end: iso(5, 7, 0) }, { start: iso(5, 23, 30), end: iso(6, 6, 30) }, { start: iso(6, 13, 0), end: iso(6, 13, 20) }]);
    expect(nights.map((n) => [n.date, n.totalMin])).toEqual([["2026-01-06", 420], ["2026-01-05", 480]]);
    expect(newNights(nights, [{ date: "2026-01-05" }]).map((n) => n.date)).toEqual(["2026-01-06"]);
  });
  test("the last weigh-in of a day is kept, only on days without a weight", () => {
    const weights = [{ time: iso(5, 7), kg: 80.44 }, { time: iso(5, 20), kg: 81.06 }, { time: iso(6, 7), kg: 80 }];
    expect(newWeights(weights, [{ date: "2026-01-06", weightKg: 79 }, { date: "2026-01-05", weightKg: null }])).toEqual([{ date: "2026-01-05", weightKg: 81.1 }]);
  });
});

describe("models on the phone", () => {
  test("the list offers Gemma 4 in two sizes, and a custom address must be an https .litertlm file", () => {
    expect(MODELS.map((m) => m.id)).toEqual(["e2b", "e4b"]);
    expect(chosenModel("e4b", "")?.name).toBe("Gemma 4 E4B");
    expect(chosenModel("unknown", "")?.id).toBe("e2b");
    expect(isModelUrl("https://huggingface.co/x/y/resolve/main/qwen.litertlm")).toBe(true);
    expect(isModelUrl("http://example.com/qwen.litertlm")).toBe(false);
    expect(isModelUrl("https://example.com/model.gguf")).toBe(false);
    expect(chosenModel("custom", "https://example.com/a/My-Model.litertlm")?.name).toBe("My-Model");
    expect(chosenModel("custom", "nope")).toBeNull();
  });
  test("a model is refused only when the phone clearly lacks the memory", () => {
    expect(fitsMemory(MODELS[0], 5.4)).toBe(true);
    expect(fitsMemory(MODELS[1], 5.4)).toBe(false);
    expect(fitsMemory(MODELS[1], 0)).toBe(true);
  });
});

describe("one-rep max shares", () => {
  test("100 kg gives 100 % down to 50 %, rounded to the plate step", () => {
    const table = percentTable(100);
    expect(table[0]).toEqual({ percent: 100, weight: 100, reps: 1 });
    expect(table.find((r) => r.percent === 75)).toEqual({ percent: 75, weight: 75, reps: 10 });
    expect(table[table.length - 1].percent).toBe(50);
    expect(percentTable(103)[1].weight).toBe(97.5);
    expect(percentTable(0)).toEqual([]);
  });
});

describe("theme colors", () => {
  const spec = { seed: DEFAULT_SEED, variant: "tonalSpot" as const, contrast: 0 };
  test("every role is a color, readable on its surface, in light and dark", () => {
    for (const dark of [false, true]) {
      const p = buildPalette(spec, dark);
      for (const value of Object.values(p)) expect(value).toMatch(/^#[0-9a-f]{6}$/);
      expect(contrastRatio(p.primary, p.primaryForeground)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.background, p.foreground)).toBeGreaterThanOrEqual(7);
      expect(contrastRatio(p.secondary, p.secondaryForeground)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.card, p.mutedForeground)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrastRatio(buildPalette(spec, true).background, "#000000")).toBeLessThan(contrastRatio(buildPalette(spec, false).background, "#000000"));
  });
  test("the source color and the contrast change the result; a bad color falls back to the default", () => {
    expect(buildPalette({ ...spec, seed: "#386a20" }, false).primary).not.toBe(buildPalette(spec, false).primary);
    const high = buildPalette({ ...spec, contrast: 1 }, false);
    const normal = buildPalette(spec, false);
    expect(contrastRatio(high.primary, high.background)).toBeGreaterThan(contrastRatio(normal.primary, normal.background));
    expect(buildPalette({ ...spec, seed: "blue" }, false)).toEqual(normal);
    // The app's own palette keeps Trainable's blue-violet whatever the source color.
    expect(buildPalette({ seed: "#386a20", variant: "featness", contrast: 1 }, false).primary).toBe("#3b55d0");
    expect(channels("#3b55d0")).toBe("59 85 208");
  });
  test("options keep the theme the user chose", () => {
    const prefs = readPrefs([{ id: "themeMode", value: "dark" }, { id: "themeSeed", value: "#386A20" }, { id: "themeVariant", value: "vibrant" }, { id: "themeContrast", value: "0.5" }, { id: "plateSetKg", value: "20,10,1.3" }], "fr-FR");
    expect(prefs).toMatchObject({ themeMode: "dark", themeSeed: "#386a20", themeVariant: "vibrant", themeContrast: 0.5 });
    expect(prefs.plateSetKg).toEqual([25, 20, 15, 10, 5, 2.5, 1.3, 1.25]);
    expect(readPrefs([], "en-US")).toMatchObject({ themeMode: "system", themeSeed: "#3b55d0", themeVariant: "featness", themeContrast: 0, aiModel: "e2b" });
  });
});
