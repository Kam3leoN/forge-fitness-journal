// Ce que les écrans lisent dans les données : dérivé pur, calculé par le moteur.
import type { Data, Exercise, Session, SetRow } from "./db/types";
import { nextOverload, type OverloadTarget } from "./engine/overload";
import { recoveryPct } from "./engine/recovery";
import { averageWork, counted } from "./engine/sets";
import { countInWeek, startOfWeek, weekDays } from "./engine/week";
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
    avgWorkSec: averageWork(sets),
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
  // Warm-up sets stay in the journal but out of records and targets.
  for (const s of counted(data.sets)) {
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

/** Tonnage de chaque jour de la semaine en cours, depuis le jour où elle commence. */
export function weekTonnage(data: Pick<Data, "sets" | "sessions">, now: Date, first: 0 | 1): { day: Date; kg: number }[] {
  return weekDays(now, first).map((day) => {
    const next = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
    const ids = new Set(data.sessions.filter((s) => new Date(s.startedAt) >= day && new Date(s.startedAt) < next).map((s) => s.id));
    return { day, kg: tonnage(data.sets.filter((s) => ids.has(s.sessionId))) };
  });
}

/** Séances de la semaine en cours, celle d'aujourd'hui comprise même si elle n'est pas finie. */
export function weekSessions(data: Pick<Data, "sessions">, now: Date, first: 0 | 1): number {
  return countInWeek(data.sessions.map((s) => new Date(s.startedAt)), now, first);
}

/** Exercices du plus pratiqué au moins pratiqué. */
export function exercisesByUse(data: Pick<Data, "sets" | "exercises">): Exercise[] {
  const count = new Map<string, number>();
  for (const s of data.sets) count.set(s.exerciseId, (count.get(s.exerciseId) ?? 0) + 1);
  return [...data.exercises].sort((a, b) => (count.get(b.id) ?? 0) - (count.get(a.id) ?? 0) || a.name.localeCompare(b.name));
}

export type HistoryItem =
  | { type: "month"; key: string; date: Date; count: number; kg: number }
  | { type: "session"; key: string; session: Session; kg: number; minutes: number; setCount: number; muscles: string[]; names: string[] };

/** Les séances terminées, de la plus récente à la plus ancienne, chaque mois précédé de son total. */
export function historyItems(data: Pick<Data, "sets" | "sessions" | "exercises">, now: Date): HistoryItem[] {
  const done = data.sessions.filter((s) => s.endedAt).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const out: HistoryItem[] = [];
  let month: Extract<HistoryItem, { type: "month" }> | null = null;
  for (const session of done) {
    const start = new Date(session.startedAt);
    const key = `${start.getFullYear()}-${start.getMonth()}`;
    if (!month || month.key !== key) {
      month = { type: "month", key, date: start, count: 0, kg: 0 };
      out.push(month);
    }
    const stats = sessionStats(data, session, now);
    const exercises = [...new Set(stats.sets.map((s) => s.exerciseId))].map((id) => data.exercises.find((e) => e.id === id));
    month.count += 1;
    month.kg += stats.tonnageKg;
    out.push({
      type: "session",
      key: session.id,
      session,
      kg: stats.tonnageKg,
      minutes: stats.minutes,
      setCount: stats.sets.length,
      muscles: [...new Set(exercises.map((e) => e?.muscle ?? "").filter(Boolean))],
      names: exercises.map((e) => e?.name ?? ""),
    });
  }
  return out;
}

/** La série la plus lourde d'un exercice, lue dans ses records. */
export function heaviestSet(records: Records): { weightKg: number; reps: number } | null {
  let best: { weightKg: number; reps: number } | null = null;
  for (const [reps, row] of Object.entries(records.bestByReps)) {
    if (!best || row.weightKg > best.weightKg || (row.weightKg === best.weightKg && Number(reps) > best.reps)) {
      best = { weightKg: row.weightKg, reps: Number(reps) };
    }
  }
  return best;
}

/** Le meilleur 1RM estimé de chaque séance où l'exercice a été fait, dans l'ordre du temps. */
export function oneRmTrend(data: Pick<Data, "sets" | "sessions">, exerciseId: string): { startedAt: string; value: number }[] {
  return exerciseHistory(data, exerciseId).map((h) => ({ startedAt: h.startedAt, value: computeRecords([h]).best1RM }));
}

/** L'ordre des exercices d'une séance : ceux déjà faits, puis ceux ajoutés à la main, sans jamais changer de place. */
export function sessionOrder(sets: SetRow[], added: string[]): string[] {
  const done = [...new Set(sets.map((s) => s.exerciseId))].filter((id) => !added.includes(id));
  return [...done, ...added];
}

/** The sets of the last session where the exercise was done, other than `exceptSessionId`. */
export function lastPerformance(data: Pick<Data, "sets" | "sessions">, exerciseId: string, exceptSessionId?: string): SetRow[] {
  const history = exerciseHistory(data, exerciseId).filter((h) => h.sessionId !== exceptSessionId);
  return (history[history.length - 1]?.sets ?? []) as SetRow[];
}

export interface MuscleState {
  muscle: string;
  /** Share recovered since it was last trained, 0 to 100. */
  pct: number;
  hoursSince: number;
  /** Working sets since the week began. */
  weekSets: number;
}

/** Every muscle trained in the last two weeks: how far it has recovered and its sets this week, the most tired first. */
export function muscleStates(data: Pick<Data, "sets" | "exercises">, now: Date, first: 0 | 1): MuscleState[] {
  const muscleOf = new Map(data.exercises.map((e) => [e.id, e.muscle.trim()]));
  const weekStart = startOfWeek(now, first).getTime();
  const byMuscle = new Map<string, SetRow[]>();
  for (const s of counted(data.sets)) {
    const muscle = muscleOf.get(s.exerciseId);
    const at = new Date(s.doneAt).getTime();
    if (!muscle || at > now.getTime() || now.getTime() - at > 14 * 86400000) continue;
    byMuscle.set(muscle, [...(byMuscle.get(muscle) ?? []), s]);
  }
  const out: MuscleState[] = [];
  for (const [muscle, sets] of byMuscle) {
    const lastAt = Math.max(...sets.map((s) => new Date(s.doneAt).getTime()));
    const lastSession = sets.find((s) => new Date(s.doneAt).getTime() === lastAt)?.sessionId;
    const hoursSince = (now.getTime() - lastAt) / 3600000;
    out.push({
      muscle,
      hoursSince,
      pct: recoveryPct(hoursSince, sets.filter((s) => s.sessionId === lastSession).length),
      weekSets: sets.filter((s) => new Date(s.doneAt).getTime() >= weekStart).length,
    });
  }
  return out.sort((a, b) => a.pct - b.pct || a.muscle.localeCompare(b.muscle));
}
