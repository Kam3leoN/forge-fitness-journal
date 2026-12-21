import { useData } from "./db/store";
import { defineNotifications, useNotificationPermission } from "./os/notifications";
import { useRestTimer } from "./restTimer";

const notifications = defineNotifications({
  rest: { label: "Fin du repos", interruption: "timeSensitive", whileOpen: "silent" },
});

/** Monté une fois à la racine : prévient à la fin du repos, même application fermée, si l'autorisation est donnée. */
export function RestNotifier() {
  const data = useData();
  const rest = useRestTimer();
  const { allowed } = useNotificationPermission();
  const exercise = rest ? data.exercises.find((e) => e.id === rest.exerciseId) : undefined;
  notifications.useSchedule(
    rest && allowed
      ? [{ id: "rest", kind: "rest", title: "Repos terminé", body: exercise ? `À toi : ${exercise.name}` : "À toi", at: new Date(rest.to) }]
      : [],
  );
  return null;
}
