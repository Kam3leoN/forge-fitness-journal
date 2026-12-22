// Following a program: its days become routines, and the app keeps track of the day to do next.
import { getData, newId, put, remove, setSetting } from "./db/store";
import type { Data, Routine } from "./db/types";
import { catalog } from "./engine/catalog";
import { currentDay, dayAfter, type Program, type ProgramDay, programById } from "./engine/programs";
import { locale } from "./locale";
import { routineItems, startRoutine } from "./routines";

const text = (pair: { en: string; fr: string }) => pair[locale.lang];
export const programText = text;

/** Adds the built-in exercises a program needs and the journal does not have yet. */
export function ensureExercises(ids: string[]) {
  const have = new Set(getData().exercises.map((e) => e.id));
  for (const exercise of catalog(locale.lang)) {
    if (ids.includes(exercise.id) && !have.has(exercise.id)) put("exercises", exercise);
  }
}

function dayRoutine(data: Pick<Data, "routines">, programId: string, position: number): Routine | undefined {
  return data.routines.find((r) => r.program === programId && r.position === position);
}

function createDayRoutine(program: Program, position: number): string {
  const day = program.days[position];
  ensureExercises(day.items.map((i) => i.exerciseId));
  const id = newId("rt");
  put("routines", { id, name: text(day.name), note: text(program.name), createdAt: new Date().toISOString(), program: program.id, position });
  day.items.forEach((item, at) => put("routineItems", { id: newId("ri"), routineId: id, exerciseId: item.exerciseId, position: at, sets: item.sets, repMin: item.repMin, repMax: item.repMax, restSec: 0 }));
  return id;
}

/** Starts following a program from its first day. The days of the program followed before stay as plain routines. */
export function followProgram(programId: string) {
  const program = programById(programId);
  if (!program) return;
  for (const routine of getData().routines) {
    if (routine.program) put("routines", { ...routine, program: "", position: null });
  }
  program.days.forEach((day, position) => {
    if (!day.cardio) createDayRoutine(program, position);
  });
  setSetting("program", program.id);
  setSetting("programAt", "0");
}

export function stopProgram() {
  remove("settings", "program");
  remove("settings", "programAt");
}

export interface Today {
  program: Program;
  position: number;
  day: ProgramDay;
  /** Names of the day's exercises, as the journal calls them. */
  names: string[];
}

/** The day of the followed program to do next, or null when no program is followed. */
export function today(data: Pick<Data, "routines" | "routineItems" | "exercises">, programId: string, at: number): Today | null {
  const program = programById(programId);
  if (!program) return null;
  const position = currentDay(at, program.days.length);
  const day = program.days[position];
  const routine = dayRoutine(data, program.id, position);
  const ids = routine ? routineItems(data, routine.id).map((i) => i.exerciseId) : day.items.map((i) => i.exerciseId);
  const builtIn = new Map(catalog(locale.lang).map((e) => [e.id, e.name]));
  const names = ids.map((id) => data.exercises.find((e) => e.id === id)?.name ?? builtIn.get(id) ?? "").filter(Boolean);
  return { program, position, day, names };
}

/** Moves on to the next day of the rotation. */
export function skipDay(now: Today) {
  setSetting("programAt", String(dayAfter(now.position, now.program.days.length)));
}

/** Opens a session with the day's exercises lined up and moves the rotation on. Returns the session id. */
export function startDay(now: Today): string {
  const routineId = dayRoutine(getData(), now.program.id, now.position)?.id ?? createDayRoutine(now.program, now.position);
  const sessionId = startRoutine(routineId);
  skipDay(now);
  return sessionId;
}

/** Notes a cardio day in the recovery journal and moves the rotation on. */
export function logCardioDay(now: Today, date: string) {
  const id = newId("r");
  put("recovery", { id, date, kind: "recuperation", activity: text(now.day.name), durationMin: now.day.cardio?.minutes ?? 0, soreness: 0, energy: 3, note: text(now.program.name), distanceKm: null });
  skipDay(now);
  return id;
}
