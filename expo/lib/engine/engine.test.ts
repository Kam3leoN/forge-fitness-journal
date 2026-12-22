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
import { buildRequest, isLocalHost, matchExercise, parseScan, readReply } from "./scan";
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
  test("each provider gets its own request, and the key never goes in the address", () => {
    const image = { base64: "AAAA", mime: "image/jpeg" };
    const claude = buildRequest({ kind: "anthropic", baseUrl: "https://api.anthropic.com/v1/", model: "m" }, "KEY", "p", image);
    expect(claude.url).toBe("https://api.anthropic.com/v1/messages");
    expect(claude.headers["x-api-key"]).toBe("KEY");
    const gemini = buildRequest({ kind: "gemini", baseUrl: "https://g/v1beta", model: "m" }, "KEY", "p", image);
    expect(gemini.url).toBe("https://g/v1beta/models/m:generateContent");
    expect(gemini.url).not.toContain("KEY");
    const local = buildRequest({ kind: "compatible", baseUrl: "http://192.168.1.10:11434/v1", model: "llava" }, "", "p", image);
    expect(local.url).toBe("http://192.168.1.10:11434/v1/chat/completions");
    expect(local.headers.Authorization).toBeUndefined();
    expect(readReply("openai", { choices: [{ message: { content: "ok" } }] })).toBe("ok");
    expect(readReply("gemini", {})).toBe("");
  });
  test("a home server needs no warning, a public one does", () => {
    expect(isLocalHost("http://192.168.1.10:11434/v1")).toBe(true);
    expect(isLocalHost("https://api.openai.com/v1")).toBe(false);
  });
});
