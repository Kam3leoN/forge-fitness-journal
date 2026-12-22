import { useData } from "./db/store";
import { t } from "./i18n";
import { usePrefs } from "./prefs";
import { defineNotifications, useNotificationPermission } from "./os/notifications";
import { useRestTimer } from "./restTimer";

const notifications = defineNotifications({
  rest: { label: "Rest timer", interruption: "timeSensitive", whileOpen: "silent" },
});

/** Monté une fois à la racine : prévient à la fin du repos, même application fermée, si l'autorisation est donnée. */
export function RestNotifier() {
  const data = useData();
  const rest = useRestTimer();
  const { allowed } = useNotificationPermission();
  const prefs = usePrefs();
  const exercise = rest ? data.exercises.find((e) => e.id === rest.exerciseId) : undefined;
  notifications.useSchedule(
    rest && allowed && prefs.restTimer
      ? [{ id: "rest", kind: "rest", title: t("notif.title"), body: exercise ? t("notif.body", { name: exercise.name }) : t("notif.bodyPlain"), at: new Date(rest.to) }]
      : [],
  );
  return null;
}
