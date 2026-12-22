import { router } from "expo-router";
import { FlatList, Pressable, View } from "react-native";

import { DateTile, Eyebrow, Figure, Icon, IconBtn, PageHeader, Panel, Pill, SectionTitle, T } from "@/components/m3";
import { useNow } from "@/components/native";
import { useToast } from "@/components/ui/Toast";
import { put, remove, useData } from "@/lib/db/store";
import type { RecoveryEntry } from "@/lib/db/types";
import { formatDuration } from "@/lib/engine/time";
import { dayLabel, distance, fromDayKey, isToday, mmss, weekdayShort } from "@/lib/format";
import { t, tn } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { useTabContent } from "@/lib/screen";
import { muscleStates, sessionStats } from "@/lib/stats";
import { useThemeColors } from "@/lib/theme";

export default function RecoveryScreen() {
  const data = useData();
  const content = useTabContent();
  const now = useNow("minute");
  const toast = useToast();
  const c = useThemeColors();
  // Redraws the distances when the unit changes.
  const prefs = usePrefs();
  const muscles = muscleStates(data, now, prefs.firstWeekday);

  const entries = [...data.recovery].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const done = data.sessions.filter((s) => s.endedAt).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const lastSession = done[0];
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const restDays = lastSession
    ? Math.max(0, Math.round((today - new Date(new Date(lastSession.startedAt).setHours(0, 0, 0, 0)).getTime()) / 86400000))
    : null;
  const training = data.sessions.some((s) => !s.endedAt);
  const nights = [...data.sleep].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7).reverse();
  const last = nights[nights.length - 1];
  const longest = Math.max(1, ...nights.map((n) => n.totalMin));
  const average = nights.length ? Math.round(nights.reduce((sum, n) => sum + n.totalMin, 0) / nights.length) : 0;
  const avgRest = lastSession ? sessionStats(data, lastSession, now).avgRestSec : 0;

  const drop = (entry: RecoveryEntry) => {
    remove("recovery", entry.id);
    toast.show({ message: t("rec.deleted"), action: { label: t("common.undo"), onPress: () => put("recovery", entry) } });
  };

  return (
    <FlatList
      className="flex-1 bg-background"
      data={entries}
      keyExtractor={(e) => e.id}
      contentContainerStyle={content}
      contentInsetAdjustmentBehavior="automatic"
      ItemSeparatorComponent={() => <View className="h-stack" />}
      ListEmptyComponent={
        <Panel>
          <T className="text-muted-foreground">{t("rec.empty")}</T>
          <Pill className="mt-inset" label={t("rec.note")} icon={{ sf: "plus", md: "add" }} onPress={() => router.push("/recovery")} />
        </Panel>
      }
      ListHeaderComponent={
        <View>
          <PageHeader
            icon={{ sf: "moon.zzz", md: "bedtime" }}
            eyebrow={t("rec.eyebrow")}
            title={t("rec.title")}
          />
          <Panel tone="tonal">
            <Eyebrow className="text-secondary-foreground">{t("rec.between")}</Eyebrow>
            <T w="x" className="text-[34px] leading-[40px] text-secondary-foreground" style={{ letterSpacing: -0.5 }}>
              {training ? t("rec.inProgress") : restDays === null ? t("rec.none") : restDays === 0 ? t("rec.doneToday") : tn("restDays", restDays)}
            </T>
            <T className="text-[15px] leading-[20px] text-secondary-foreground">
              {lastSession ? t("rec.last", { day: dayLabel(new Date(lastSession.startedAt), now) }) : t("rec.hint")}
            </T>
          </Panel>
          <View className="mt-item flex-row gap-item">
            <Panel className="flex-1">
              <Figure value={average ? formatDuration(average) : "–"} label={t("sleep.average")} size={22} />
            </Panel>
            <Panel className="flex-1">
              <Figure value={avgRest ? mmss(avgRest) : "–"} label={t("rec.setRest")} size={22} />
            </Panel>
          </View>
          {muscles.length > 0 ? (
            <>
              <SectionTitle>{t("muscle.title")}</SectionTitle>
              <Panel>
                <T className="mb-item text-[15px] leading-[20px] text-muted-foreground">{t("muscle.hint")}</T>
                <View className="gap-item">
                  {muscles.map((m) => (
                    <View key={m.muscle} accessibilityLabel={t("muscle.a11y", { muscle: m.muscle, pct: m.pct })}>
                      <View className="flex-row items-baseline gap-stack">
                        <T w="b" numberOfLines={1} className="flex-1">{m.muscle}</T>
                        <T className="text-[13px] leading-[18px] text-muted-foreground">{tn("weekSets", m.weekSets)}</T>
                        <T w="b" className={m.pct >= 100 ? "w-[52px] text-right text-primary" : "w-[52px] text-right"} style={{ fontVariant: ["tabular-nums"] }}>{`${m.pct} %`}</T>
                      </View>
                      <View className="mt-inline h-[8px] overflow-hidden rounded-full bg-muted">
                        <View className={m.pct >= 100 ? "h-[8px] rounded-full bg-primary" : "h-[8px] rounded-full bg-accent-foreground"} style={{ width: `${Math.max(4, m.pct)}%` }} />
                      </View>
                    </View>
                  ))}
                </View>
              </Panel>
            </>
          ) : null}
          <SectionTitle action={<IconBtn sf="plus" md="add" tone="tonal" label={t("sleep.add")} onPress={() => router.push("/sleep")} />}>{t("sleep.title")}</SectionTitle>
          {last ? (
            <Panel>
              <Eyebrow>{isToday(fromDayKey(last.date)) ? t("sleep.lastNight") : t("sleep.nightOf", { day: dayLabel(fromDayKey(last.date)) })}</Eyebrow>
              <View className="flex-row items-end gap-inset">
                <View className="flex-1">
                  <Figure value={formatDuration(last.totalMin)} size={34} />
                  <T className="text-[15px] text-muted-foreground">{`${last.bedTime} → ${last.wakeTime}`}</T>
                </View>
                <View className="h-[72px] flex-1 flex-row items-end gap-inline" accessibilityLabel={t("sleep.a11y")}>
                  {nights.map((n) => (
                    <View key={n.id} className="flex-1 items-center gap-inline">
                      <View className={n.totalMin >= 420 ? "w-full rounded-full bg-primary" : "w-full rounded-full bg-accent"} style={{ height: 8 + (n.totalMin / longest) * 44 }} />
                      <T className="text-[11px] leading-[14px] text-muted-foreground">{weekdayShort(fromDayKey(n.date).getDay()).slice(0, 1).toUpperCase()}</T>
                    </View>
                  ))}
                </View>
              </View>
            </Panel>
          ) : (
            <Panel>
              <T className="text-muted-foreground">{t("sleep.hint")}</T>
              <Pill className="mt-inset" label={t("sleep.add")} icon={{ sf: "moon.zzz", md: "bedtime" }} onPress={() => router.push("/sleep")} />
            </Panel>
          )}
          <SectionTitle action={<IconBtn sf="plus" md="add" tone="tonal" label={t("rec.note")} onPress={() => router.push("/recovery")} />}>{t("rec.journal")}</SectionTitle>
        </View>
      }
      renderItem={({ item }) => {
        const day = fromDayKey(item.date);
        return (
          <View className="flex-row items-start gap-item rounded-card bg-card p-item">
            <DateTile date={day.getDate()} weekday={weekdayShort(day.getDay())} />
            <View className="flex-1">
              <View className="flex-row items-center gap-inline">
                {item.kind === "decompression" ? <Icon sf="arrow.up.arrow.down" md="swap_vert" size={16} color={c.primary} /> : <Icon sf="leaf" md="eco" size={16} color={c.primary} />}
                <Eyebrow className="text-primary">{t(`rec.${item.kind}`)}</Eyebrow>
              </View>
              <T w="b">{item.activity}</T>
              <T className="text-[15px] leading-[20px] text-muted-foreground">{`${t("rec.line", { min: item.durationMin, s: item.soreness, e: item.energy })}${item.distanceKm ? ` · ${distance(item.distanceKm)}` : ""}`}</T>
              {item.note ? <T className="mt-inline text-[15px] leading-[20px]">{item.note}</T> : null}
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={t("rec.deleteA11y", { name: item.activity })} onPress={() => drop(item)} className="h-[48px] w-[48px] items-center justify-center rounded-full active:bg-muted">
              <Icon sf="xmark" md="close" size={20} color={c.mutedForeground} />
            </Pressable>
          </View>
        );
      }}
    />
  );
}
