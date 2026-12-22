import type { AndroidSymbol, SFSymbol } from "expo-symbols";
import { useCallback, useEffect, useState } from "react";
import { AppState, Platform, View } from "react-native";

import { Icon, Pill, T } from "@/components/m3";
import { setSetting } from "@/lib/db/store";
import { askHealth, askHeart, type HealthState, healthState, openHealth } from "@/lib/health";
import { t } from "@/lib/i18n";
import { useNotificationPermission } from "@/lib/os/notifications";
import { useThemeColors } from "@/lib/theme";

function Card({ sf, md, title, status, good, text, children }: { sf: SFSymbol; md: AndroidSymbol; title: string; status: string; good: boolean; text: string; children?: React.ReactNode }) {
  const c = useThemeColors();
  return (
    <View className="rounded-hero bg-card p-margin">
      <View className="flex-row items-center gap-item">
        <View className="h-[52px] w-[52px] items-center justify-center rounded-[18px] bg-secondary">
          <Icon sf={sf} md={md} size={24} color={c.secondaryForeground} />
        </View>
        <View className="flex-1">
          <T w="b">{title}</T>
          <T w="m" className={good ? "text-[15px] leading-[20px] text-primary" : "text-[15px] leading-[20px] text-muted-foreground"}>{status}</T>
        </View>
      </View>
      <T className="mt-item text-[15px] leading-[20px] text-muted-foreground">{text}</T>
      {children}
    </View>
  );
}

/** The notification permission: what it brings, its state, and the button that opens Android's request. */
export function NotificationPermissionCard() {
  const { state, allowed, ask, openSettings } = useNotificationPermission();
  const installed = Platform.OS !== "web";
  return (
    <Card
      sf="bell"
      md="notifications"
      title={t("perm.notifications")}
      good={allowed}
      status={!installed ? t("perm.installedOnly") : allowed ? t("perm.allowed") : state === "denied" ? t("perm.denied") : t("perm.notAsked")}
      text={t("perm.notifText")}
    >
      {installed && !allowed ? (
        state === "denied" ? (
          <Pill className="mt-inset" variant="tonal" label={t("perm.openSettings")} onPress={() => void openSettings()} />
        ) : (
          <Pill className="mt-inset" label={t("perm.allow")} icon={{ sf: "bell", md: "notifications" }} onPress={() => void ask()} />
        )
      ) : null}
    </Card>
  );
}

/** Where Health Connect access stands; checked again whenever the app comes back to the front. */
export function useHealthState(): [HealthState | null, () => Promise<void>] {
  const [state, setState] = useState<HealthState | null>(null);
  const refresh = useCallback(async () => setState(await healthState()), []);
  useEffect(() => {
    void refresh();
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") void refresh();
    });
    return () => sub.remove();
  }, [refresh]);
  return [state, refresh];
}

/** Heart rate through Health Connect: allowing it also turns the option on. */
export function HeartPermissionCard() {
  const [state, refresh] = useHealthState();
  const allow = async () => {
    const next = await askHeart();
    if (next === "granted") setSetting("heartRate", "1");
    await refresh();
  };
  return (
    <Card
      sf="heart"
      md="favorite"
      title={t("health.title")}
      good={state === "granted"}
      status={state === "granted" ? t("perm.heartAllowed") : state === "denied" ? t("perm.heartDenied") : state === "missing" ? t("health.missing") : t("health.unavailable")}
      text={t("health.text")}
    >
      {state === "denied" ? <Pill className="mt-inset" label={t("health.allow")} icon={{ sf: "heart", md: "favorite" }} onPress={() => void allow()} /> : null}
      {state === "granted" || state === "missing" ? <Pill className="mt-inset" variant="tonal" label={t("health.open")} onPress={openHealth} /> : null}
    </Card>
  );
}

/** Every kind of health data at once, for the first launch: heart rate, steps, sleep, weight and the rest. */
export function HealthPermissionCard() {
  const [state, refresh] = useHealthState();
  const allow = async () => {
    const granted = await askHealth();
    if (granted.includes("HeartRate")) setSetting("heartRate", "1");
    if (granted.includes("SleepSession") || granted.includes("Weight")) setSetting("healthSync", "1");
    await refresh();
  };
  return (
    <Card
      sf="heart"
      md="favorite"
      title={t("health.row")}
      good={state === "granted"}
      status={state === "granted" ? t("perm.allowed") : state === "denied" ? t("perm.notAsked") : state === "missing" ? t("health.missing") : t("health.unavailable")}
      text={t("health.sources")}
    >
      {state === "denied" ? <Pill className="mt-inset" label={t("health.allowAll")} icon={{ sf: "heart", md: "favorite" }} onPress={() => void allow()} /> : null}
      {state === "granted" || state === "missing" ? <Pill className="mt-inset" variant="tonal" label={t("health.open")} onPress={openHealth} /> : null}
    </Card>
  );
}
