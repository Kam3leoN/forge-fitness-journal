import type { Data } from "./db/types";
import { toCSV, toJSON } from "./engine/exportData";
import { setTonnage } from "./engine/pr";

/** Une ligne par série, avec sa séance et son exercice : le tableau qui s'ouvre dans un tableur. */
export function setsCSV(data: Pick<Data, "sets" | "sessions" | "exercises">): string {
  const rows = [...data.sets]
    .sort((a, b) => a.doneAt.localeCompare(b.doneAt))
    .map((s) => {
      const session = data.sessions.find((x) => x.id === s.sessionId);
      const exercise = data.exercises.find((x) => x.id === s.exerciseId);
      return {
        session_start: session?.startedAt ?? "",
        session_end: session?.endedAt ?? "",
        exercise: exercise?.name ?? "",
        set_time: s.doneAt,
        reps: s.reps,
        weight_kg: s.weightKg,
        tonnage_kg: setTonnage(s),
        rest_s: s.restSec,
        rpe: s.rpe ?? "",
        avg_heart_rate: session?.avgHr ?? "",
        max_heart_rate: session?.maxHr ?? "",
      };
    });
  return toCSV(rows, ["session_start", "session_end", "exercise", "set_time", "reps", "weight_kg", "tonnage_kg", "rest_s", "rpe", "avg_heart_rate", "max_heart_rate"]);
}

export function fullJSON(data: Omit<Data, "snapshots">): string {
  return toJSON({ application: "Featness", version: 2, exportedAt: new Date().toISOString(), ...data, settings: data.settings.filter((s) => !s.id.startsWith("lock")) });
}
