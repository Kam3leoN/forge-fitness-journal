// Routines: the exercises of one kind of session, kept in order, and the session started from them.
import { getData, newId, put, remove, setSetting } from "./db/store";
import type { Data, Exercise, Routine, RoutineItem } from "./db/types";

export function routineItems(data: Pick<Data, "routineItems">, routineId: string): RoutineItem[] {
  return data.routineItems.filter((i) => i.routineId === routineId).sort((a, b) => a.position - b.position);
}

export function createRoutine(name: string): string {
  const id = newId("rt");
  put("routines", { id, name, note: "", createdAt: new Date().toISOString() });
  return id;
}

export function addToRoutine(routineId: string, exercise: Exercise) {
  const items = routineItems(getData(), routineId);
  put("routineItems", { id: newId("ri"), routineId, exerciseId: exercise.id, position: items.length, sets: 3, repMin: exercise.repMin, repMax: exercise.repMax, restSec: exercise.restSec });
}

/** Swaps an exercise with its neighbour; nothing happens at either end. */
export function moveInRoutine(routineId: string, itemId: string, direction: -1 | 1) {
  const items = routineItems(getData(), routineId);
  const at = items.findIndex((i) => i.id === itemId);
  const to = at + direction;
  if (at < 0 || to < 0 || to >= items.length) return;
  put("routineItems", { ...items[at], position: to });
  put("routineItems", { ...items[to], position: at });
}

export function deleteRoutine(routine: Routine): { routine: Routine; items: RoutineItem[] } {
  const items = routineItems(getData(), routine.id);
  for (const item of items) remove("routineItems", item.id);
  remove("routines", routine.id);
  return { routine, items };
}

export function restoreRoutine(saved: { routine: Routine; items: RoutineItem[] }) {
  put("routines", saved.routine);
  for (const item of saved.items) put("routineItems", item);
}

/** Opens a session with the routine's exercises lined up, or adds them to the one already open. Returns its id. */
export function startRoutine(routineId: string): string {
  const data = getData();
  const ids = routineItems(data, routineId).map((i) => i.exerciseId).filter((id) => data.exercises.some((e) => e.id === id));
  const open = data.sessions.find((s) => !s.endedAt);
  const id = open?.id ?? newId("s");
  if (!open) put("sessions", { id, startedAt: new Date().toISOString(), endedAt: null, note: "" });
  const draft = (data.settings.find((s) => s.id === `draft:${id}`)?.value ?? "").split(",").filter(Boolean);
  setSetting(`draft:${id}`, [...new Set([...draft, ...ids])].join(","));
  return id;
}
