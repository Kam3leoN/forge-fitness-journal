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
        seance_debut: session?.startedAt ?? "",
        seance_fin: session?.endedAt ?? "",
        exercice: exercise?.name ?? "",
        serie_heure: s.doneAt,
        reps: s.reps,
        poids_kg: s.weightKg,
        tonnage_kg: setTonnage(s),
        repos_s: s.restSec,
      };
    });
  return toCSV(rows, ["seance_debut", "seance_fin", "exercice", "serie_heure", "reps", "poids_kg", "tonnage_kg", "repos_s"]);
}

export function fullJSON(data: Omit<Data, "snapshots">): string {
  return toJSON({ application: "Featness", version: 1, exportedAt: new Date().toISOString(), ...data });
}
