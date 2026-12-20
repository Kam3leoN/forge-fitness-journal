// Ce que les écrans lisent dans les données : dérivé pur, calculé par le moteur.
import type { Data, Exercise, Session, SetRow } from "./db/types";
import { nextOverload, type OverloadTarget } from "./engine/overload";
import { computeRecords, density, detectNewRecords, type NewRecord, type Records, type SessionInput, tonnage } from "./engine/pr";

type Sets = Pick<Data, "sets">;

export const byTime = (a: SetRow, b: SetRow) => a.doneAt.localeCompare(b.doneAt);

export function sessionSets(data: Sets, sessionId: string): SetRow[] {
  return data.sets.filter((s) => s.sessionId === sessionId).sort(byTime);
}

export function sessionMinutes(session: Session, now: Date): number {
  const end = session.endedAt ? new Date(session.endedAt).getTime() : now.getTime();
  return Math.max(0, (end - new Date(session.startedAt).getTime()) / 60000);
}

export function sessionStats(data: Sets, session: Session, now: Date) {
  const sets = sessionSets(data, session.id);
  const kg = tonnage(sets);
  const minutes = sessionMinutes(session, now);
  const rests = sets.filter((s) => s.restSec > 0);
  return {
    sets,
    tonnageKg: kg,
    minutes,
    density: density(kg, minutes),
    avgRestSec: rests.length ? Math.round(rests.reduce((n, s) => n + s.restSec, 0) / rests.length) : 0,
  };
}

/** Temps passé sur un exercice : de la première à la dernière série, plus une minute pour la dernière. */
function spanMinutes(sets: SetRow[]): number {
  if (sets.length === 0) return 0;
  const times = sets.map((s) => new Date(s.doneAt).getTime());
  return (Math.max(...times) - Math.min(...times)) / 60000 + 1;
}

export interface ExerciseSession extends SessionInput {
  sessionId: string;
  startedAt: string;
}

/** Les séances où l'exercice a été fait, de la plus ancienne à la plus récente. */
export function exerciseHistory(data: Pick<Data, "sets" | "sessions">, exerciseId: string): ExerciseSession[] {
  const bySession = new Map<string, SetRow[]>();
  for (const s of data.sets) {
    if (s.exerciseId !== exerciseId) continue;
    bySession.set(s.sessionId, [...(bySession.get(s.sessionId) ?? []), s]);
  }
  const out: ExerciseSession[] = [];
  for (const [sessionId, sets] of bySession) {
    const session = data.sessions.find((x) => x.id === sessionId);
    if (!session) continue;
    out.push({ sessionId, startedAt: session.startedAt, sets: sets.sort(byTime), durationMin: spanMinutes(sets) });
  }
  return out.sort((a, b) => a.startedAt.localeCompare(b.startedAt));
}

export function exerciseRecords(data: Pick<Data, "sets" | "sessions">, exerciseId: string): Records {
  return computeRecords(exerciseHistory(data, exerciseId));
}

/** L'objectif de la prochaine fois, d'après la dernière séance autre que `exceptSessionId`. */
export function overloadFor(data: Pick<Data, "sets" | "sessions">, exercise: Exercise, exceptSessionId?: string): OverloadTarget | null {
  const history = exerciseHistory(data, exercise.id).filter((h) => h.sessionId !== exceptSessionId);
  const last = history[history.length - 1];
  return last ? nextOverload(last.sets, exercise) : null;
}

/** Les records battus pendant une séance, exercice par exercice. */
export function sessionRecords(data: Pick<Data, "sets" | "sessions" | "exercises">, sessionId: string): { exercise: Exercise; record: NewRecord }[] {
  const out: { exercise: Exercise; record: NewRecord }[] = [];
  for (const exercise of data.exercises) {
    const history = exerciseHistory(data, exercise.id);
    const current = history.find((h) => h.sessionId === sessionId);
    if (!current) continue;
    const previous = history.filter((h) => h.startedAt < current.startedAt);
    for (const record of detectNewRecords(previous, current)) out.push({ exercise, record });
  }
  return out;
}

/** Tonnage des sept derniers jours, du plus ancien à aujourd'hui. */
export function weekTonnage(data: Pick<Data, "sets" | "sessions">, now: Date): { day: Date; kg: number }[] {
  const days: { day: Date; kg: number }[] = [];
  for (let back = 6; back >= 0; back--) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back);
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back + 1);
    const ids = new Set(
      data.sessions.filter((s) => new Date(s.startedAt) >= day && new Date(s.startedAt) < next).map((s) => s.id),
    );
    days.push({ day, kg: tonnage(data.sets.filter((s) => ids.has(s.sessionId))) });
  }
  return days;
}

/** Exercices du plus pratiqué au moins pratiqué. */
export function exercisesByUse(data: Pick<Data, "sets" | "exercises">): Exercise[] {
  const count = new Map<string, number>();
  for (const s of data.sets) count.set(s.exerciseId, (count.get(s.exerciseId) ?? 0) + 1);
  return [...data.exercises].sort((a, b) => (count.get(b.id) ?? 0) - (count.get(a.id) ?? 0) || a.name.localeCompare(b.name));
}
