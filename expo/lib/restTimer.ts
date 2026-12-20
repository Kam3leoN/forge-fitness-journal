import { remove, setSetting, useData } from "./db/store";

export interface RestTimer {
  /** Fin du repos, horodatage ISO. */
  to: string;
  exerciseId: string;
}

/** Le repos en cours est gardé dans la base : il reprend si l'on quitte l'écran. */
export function useRestTimer(): RestTimer | null {
  const raw = useData().settings.find((s) => s.id === "rest")?.value;
  if (!raw) return null;
  try {
    return JSON.parse(raw) as RestTimer;
  } catch {
    return null;
  }
}

export function startRest(seconds: number, exerciseId: string) {
  setSetting("rest", JSON.stringify({ to: new Date(Date.now() + seconds * 1000).toISOString(), exerciseId }));
}

export function shiftRest(timer: RestTimer, seconds: number) {
  const to = Math.max(Date.now() + 1000, new Date(timer.to).getTime() + seconds * 1000);
  setSetting("rest", JSON.stringify({ ...timer, to: new Date(to).toISOString() }));
}

export function stopRest() {
  remove("settings", "rest");
}
