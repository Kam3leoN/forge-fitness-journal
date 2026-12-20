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
