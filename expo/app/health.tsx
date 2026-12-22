import type { AndroidSymbol, SFSymbol } from "expo-symbols";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, View } from "react-native";

import { Eyebrow, Group, Icon, NavRow, Panel, Pill, SectionTitle, T } from "@/components/m3";
import { Toggle } from "@/components/native";
import { useToast } from "@/components/ui/Toast";
import { setSetting } from "@/lib/db/store";
import { type Night, nightsByDay } from "@/lib/engine/health";
import { formatDuration } from "@/lib/engine/time";
import { dayLabel, distance, fromDayKey, num } from "@/lib/format";
import { askHealth, type DaySummary, emptyDay, grantedTypes, HEALTH_TYPES, HealthConnect, type HealthType, openHealth, readDay, readSleeps } from "@/lib/health";
import { importHealth } from "@/lib/healthSync";
import { t } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { usePushedContent } from "@/lib/screen";
import { useThemeColors } from "@/lib/theme";

function Tile({ sf, md, label, value, unit }: { sf: SFSymbol; md: AndroidSymbol; label: string; value: string; unit?: string }) {
  const c = useThemeColors();
  return (
    <View className="min-h-[96px] grow basis-[45%] rounded-[22px] bg-card p-item">
      <View className="flex-row items-center gap-inline">
        <Icon sf={sf} md={md} size={18} color={c.primary} />
        <T className="flex-1 text-[13px] leading-[18px] text-muted-foreground" numberOfLines={1}>{label}</T>
      </View>
      <View className="mt-stack flex-row items-baseline gap-inline">
        <T w="x" className="text-[28px] leading-[34px]" style={{ fontVariant: ["tabular-nums"] }}>{value}</T>
        {unit ? <T className="text-[15px] text-muted-foreground">{unit}</T> : null}
      </View>
    </View>
  );
}

/** What the watch, the band or the phone wrote to Health Connect today, and the import of nights and weigh-ins. */
export default function HealthScreen() {
  const prefs = usePrefs();
  const content = usePushedContent();
  const toast = useToast();
  const [types, setTypes] = useState<HealthType[] | null>(null);
  const [day, setDay] = useState<DaySummary | null>(null);
  const [night, setNight] = useState<Night | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const granted = await grantedTypes();
    setTypes(granted);
    const [summary, sleeps] = await Promise.all([readDay(new Date()).catch(() => emptyDay), readSleeps(2).catch(() => [])]);
    setDay(summary);
    setNight(nightsByDay(sleeps)[0] ?? null);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const allow = async () => {
    await askHealth();
    await refresh();
  };

  const bring = async () => {
    setBusy(true);
    const result = await importHealth(30);
    setBusy(false);
    toast.show({ message: result.nights + result.weights === 0 ? t("health.importNone") : t("health.imported", { nights: result.nights, weights: result.weights }) });
  };

  const all = types !== null && types.length === HEALTH_TYPES.length;
  const some = types !== null && types.length > 0;
  const show = (v: number | null) => (v === null ? "–" : num(v));

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={content} contentInsetAdjustmentBehavior="automatic">
      <Panel tone={some ? "card" : "tonal"}>
        <Eyebrow className={some ? "text-primary" : "text-secondary-foreground"}>Health Connect</Eyebrow>
        <T w="x" className={some ? "text-[28px] leading-[34px]" : "text-[28px] leading-[34px] text-secondary-foreground"} style={{ letterSpacing: -0.5 }}>
          {!HealthConnect ? t("health.unavailable") : types === null ? t("heart.reading") : all ? t("health.allAllowed") : some ? t("health.someAllowed", { n: types.length, total: HEALTH_TYPES.length }) : t("health.noneAllowed")}
        </T>
        <T className={some ? "mt-inline text-[15px] leading-[20px] text-muted-foreground" : "mt-inline text-[15px] leading-[20px] text-secondary-foreground"}>{t("health.sources")}</T>
        {HealthConnect && types !== null ? (
          <View className="mt-inset flex-row flex-wrap gap-stack">
            {all ? null : <Pill label={t("health.allowAll")} icon={{ sf: "heart", md: "favorite" }} onPress={() => void allow()} />}
            <Pill variant={all ? "tonal" : "text"} label={t("health.open")} onPress={openHealth} />
          </View>
        ) : null}
      </Panel>

      <SectionTitle>{t("health.today")}</SectionTitle>
      {day === null ? (
        <View className="flex-row flex-wrap gap-stack" accessibilityLabel={t("heart.reading")}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} className="min-h-[96px] grow basis-[45%] rounded-[22px] bg-muted" />
          ))}
        </View>
      ) : (
        <View className="flex-row flex-wrap gap-stack">
          <Tile sf="figure.walk" md="directions_walk" label={t("health.steps")} value={show(day.steps)} />
          <Tile sf="map" md="route" label={t("health.distance")} value={day.distanceKm === null ? "–" : distance(day.distanceKm).split(" ")[0]} unit={day.distanceKm === null ? undefined : prefs.distanceUnit} />
          <Tile sf="flame" md="local_fire_department" label={t("health.calories")} value={show(day.activeKcal)} unit={day.activeKcal === null ? undefined : "kcal"} />
          <Tile sf="heart" md="favorite" label={t("health.restingHr")} value={show(day.restingHr)} unit={day.restingHr === null ? undefined : t("heart.bpm")} />
          <Tile sf="waveform.path.ecg" md="monitor_heart" label={t("health.hrv")} value={show(day.hrvMs)} unit={day.hrvMs === null ? undefined : "ms"} />
          <Tile sf="drop" md="water_drop" label={t("health.spo2")} value={show(day.spo2)} unit={day.spo2 === null ? undefined : "%"} />
        </View>
      )}
      {day !== null && !some ? <T className="mt-stack text-[15px] leading-[20px] text-muted-foreground">{HealthConnect ? t("health.emptyHint") : t("health.previewHint")}</T> : null}

      <SectionTitle>{t("health.night")}</SectionTitle>
      <Panel>
        {night ? (
          <View>
            <Eyebrow>{t("sleep.nightOf", { day: dayLabel(fromDayKey(night.date)) })}</Eyebrow>
            <T w="x" className="text-[34px] leading-[40px]" style={{ letterSpacing: -0.5, fontVariant: ["tabular-nums"] }}>{formatDuration(night.totalMin)}</T>
            <T className="text-[15px] leading-[20px] text-muted-foreground">{`${night.bedTime} → ${night.wakeTime}`}</T>
            {night.deepMin + night.lightMin + night.remMin > 0 ? (
              <T className="mt-stack text-[15px] leading-[20px]">{t("health.stages", { light: formatDuration(night.lightMin), deep: formatDuration(night.deepMin), rem: formatDuration(night.remMin), awake: formatDuration(night.awakeMin) })}</T>
            ) : null}
          </View>
        ) : (
          <T className="text-muted-foreground">{t("health.noNight")}</T>
        )}
      </Panel>

      <SectionTitle>{t("health.import")}</SectionTitle>
      <T className="text-[15px] leading-[20px] text-muted-foreground">{t("health.importText")}</T>
      <Pill className="mt-inset" size="lg" disabled={busy || !some} label={busy ? t("heart.reading") : t("health.importNow")} icon={{ sf: "square.and.arrow.down", md: "download" }} onPress={() => void bring()} />
      {!some ? <T className="mt-stack text-[13px] leading-[18px] text-muted-foreground">{HealthConnect ? t("health.importNeeds") : t("health.previewHint")}</T> : null}
      <Group className="mt-item">
        <Toggle label={t("health.auto")} detail={t("health.autoDetail")} value={prefs.healthSync} onChange={(on) => setSetting("healthSync", on ? "1" : "0")} />
      </Group>

      <NavRow className="mt-group" icon={{ sf: "figure", md: "accessibility_new" }} label={t("nav.bmi")} detail={t("bmi.rowDetail")} onPress={() => router.push("/bmi")} />
    </ScrollView>
  );
}
