export interface Exercise {
  id: string;
  name: string;
  /** "corps": bodyweight or bands, where a set may carry no load. */
  kind: "machine" | "libre" | "corps";
  muscle: string;
  repMin: number;
  repMax: number;
  incrementKg: number;
  /** Repos de base en secondes ; 0 = automatique selon les répétitions. */
  restSec: number;
  // Réglages de machine
  seat: string;
  backrest: string;
  grip: string;
  range: string;
  machineNotes: string;
  // Observations corporelles
  pain: number;
  mobility: number;
  bodyNotes: string;
}

export interface Session {
  id: string;
  /** Horodatages ISO. */
  startedAt: string;
  endedAt: string | null;
  note: string;
  /** Heart rate read from Health Connect once the session is over. */
  avgHr?: number | null;
  maxHr?: number | null;
  /** Seconds in zones 1 to 5, as JSON. */
  hrZones?: string | null;
}

export interface SetRow {
  id: string;
  sessionId: string;
  exerciseId: string;
  reps: number;
  weightKg: number;
  doneAt: string;
  /** Repos pris avant cette série, en secondes (0 pour la première). */
  restSec: number;
  /** Perceived effort, 6 to 10; null when not rated. */
  rpe?: number | null;
  /** Seconds between "Start the set" and "Log the set"; 0 or null when the set was not timed. */
  workSec?: number | null;
  /** "warmup", "drop" or "failure"; empty for a plain working set. */
  kind?: string | null;
}

export interface BodyEntry {
  id: string;
  date: string;
  weightKg: number | null;
  neckCm: number | null;
  chestCm: number | null;
  armCm: number | null;
  forearmCm: number | null;
  wristCm: number | null;
  waistCm: number | null;
  hipsCm: number | null;
  thighCm: number | null;
  calfCm: number | null;
}

export interface SleepEntry {
  id: string;
  /** Jour du lever. */
  date: string;
  bedTime: string;
  wakeTime: string;
  totalMin: number;
}

export interface RecoveryEntry {
  id: string;
  date: string;
  kind: "recuperation" | "decompression";
  activity: string;
  durationMin: number;
  soreness: number;
  energy: number;
  note: string;
  distanceKm?: number | null;
}

/** A program: the exercises of one kind of session, in order. */
export interface Routine {
  id: string;
  name: string;
  note: string;
  createdAt: string;
  /** The program this routine is a day of, and which day; empty for a routine the user made. */
  program?: string | null;
  position?: number | null;
}

export interface RoutineItem {
  id: string;
  routineId: string;
  exerciseId: string;
  position: number;
  sets: number;
  repMin: number;
  repMax: number;
  restSec: number;
}

export interface Snapshot {
  id: string;
  createdAt: string;
  payload: string;
}

export interface Setting {
  id: string;
  value: string;
}

export interface Data {
  exercises: Exercise[];
  sessions: Session[];
  sets: SetRow[];
  body: BodyEntry[];
  sleep: SleepEntry[];
  recovery: RecoveryEntry[];
  routines: Routine[];
  routineItems: RoutineItem[];
  snapshots: Snapshot[];
  settings: Setting[];
}

export type TableName = keyof Data;

export const emptyData = (): Data => ({
  exercises: [],
  sessions: [],
  sets: [],
  body: [],
  sleep: [],
  recovery: [],
  routines: [],
  routineItems: [],
  snapshots: [],
  settings: [],
});

type ColumnType = "TEXT" | "REAL" | "INTEGER";

/** Colonnes SQLite de chaque table ; `id` est toujours la clé primaire. */
export const SCHEMA: { [T in TableName]: Record<keyof Required<Data[T][number]> & string, ColumnType> } = {
  exercises: {
    id: "TEXT", name: "TEXT", kind: "TEXT", muscle: "TEXT", repMin: "INTEGER", repMax: "INTEGER", incrementKg: "REAL",
    restSec: "INTEGER", seat: "TEXT", backrest: "TEXT", grip: "TEXT", range: "TEXT", machineNotes: "TEXT",
    pain: "INTEGER", mobility: "INTEGER", bodyNotes: "TEXT",
  },
  sessions: { id: "TEXT", startedAt: "TEXT", endedAt: "TEXT", note: "TEXT", avgHr: "INTEGER", maxHr: "INTEGER", hrZones: "TEXT" },
  sets: { id: "TEXT", sessionId: "TEXT", exerciseId: "TEXT", reps: "INTEGER", weightKg: "REAL", doneAt: "TEXT", restSec: "INTEGER", rpe: "REAL", workSec: "INTEGER", kind: "TEXT" },
  body: {
    id: "TEXT", date: "TEXT", weightKg: "REAL", neckCm: "REAL", chestCm: "REAL", armCm: "REAL", forearmCm: "REAL",
    wristCm: "REAL", waistCm: "REAL", hipsCm: "REAL", thighCm: "REAL", calfCm: "REAL",
  },
  sleep: { id: "TEXT", date: "TEXT", bedTime: "TEXT", wakeTime: "TEXT", totalMin: "INTEGER" },
  recovery: {
    id: "TEXT", date: "TEXT", kind: "TEXT", activity: "TEXT", durationMin: "INTEGER", soreness: "INTEGER",
    energy: "INTEGER", note: "TEXT", distanceKm: "REAL",
  },
  routines: { id: "TEXT", name: "TEXT", note: "TEXT", createdAt: "TEXT", program: "TEXT", position: "INTEGER" },
  routineItems: { id: "TEXT", routineId: "TEXT", exerciseId: "TEXT", position: "INTEGER", sets: "INTEGER", repMin: "INTEGER", repMax: "INTEGER", restSec: "INTEGER" },
  snapshots: { id: "TEXT", createdAt: "TEXT", payload: "TEXT" },
  settings: { id: "TEXT", value: "TEXT" },
};

export const TABLES = Object.keys(SCHEMA) as TableName[];

export interface Driver {
  /** "sqlite" sur le téléphone ; "provisoire" quand SQLite n'est pas disponible (aperçu). */
  kind: "sqlite" | "provisoire";
  load(): Promise<Data>;
  put<T extends TableName>(table: T, row: Data[T][number]): Promise<void>;
  remove(table: TableName, id: string): Promise<void>;
  replace(data: Data): Promise<void>;
}
