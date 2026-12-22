import { router } from "expo-router";
import { FlatList, Pressable, View } from "react-native";

import { Eyebrow, Figure, Icon, IconBtn, PageHeader, Panel, T } from "@/components/m3";
import { useNow } from "@/components/native";
import { type DayMark, dayKey, MonthGrid } from "@/components/ui/MonthGrid";
import { useData } from "@/lib/db/store";
import { tonnage } from "@/lib/engine/pr";
import { bigWeight, weight, wNum, wUnit } from "@/lib/format";
import { t } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { useTabContent } from "@/lib/screen";
import { exerciseRecords, exercisesByUse, heaviestSet, overloadFor, sessionStats } from "@/lib/stats";
import { useThemeColors } from "@/lib/theme";

export default function ProgressScreen() {
  const data = useData();
  const content = useTabContent();
  const c = useThemeColors();
  const now = useNow("minute");
  const prefs = usePrefs();
  const total = bigWeight(tonnage(data.sets)).split(" ");
  const exercises = exercisesByUse(data);
  const done = data.sessions.filter((s) => s.endedAt);

  // Un jour de séance est marqué d'autant plus fort que le tonnage est élevé.
  const perDay = new Map<string, number>();
  for (const s of done) {
    const key = dayKey(new Date(s.startedAt));
    perDay.set(key, (perDay.get(key) ?? 0) + sessionStats(data, s, now).tonnageKg);
  }
  const top = Math.max(1, ...perDay.values());
  const marks: Record<string, DayMark> = {};
  for (const [key, kg] of perDay) marks[key] = { level: kg > top * 0.66 ? 3 : kg > top * 0.33 ? 2 : 1, label: t("progress.mark", { weight: bigWeight(kg) }) };

  return (
    <FlatList
      className="flex-1 bg-background"
      data={exercises}
      keyExtractor={(e) => e.id}
      contentContainerStyle={content}
      contentInsetAdjustmentBehavior="automatic"
      ItemSeparatorComponent={() => <View className="h-item" />}
      ListHeaderComponent={
        <View className="mb-item">
          <PageHeader icon={{ sf: "chart.line.uptrend.xyaxis", md: "trending_up" }} eyebrow={t("progress.eyebrow")} title={t("progress.title")}  action={<IconBtn sf="function" md="calculate" tone="tonal" label={t("nav.onerm")} onPress={() => router.push("/onerm")} />} />
          <Panel>
            <View className="flex-row gap-inset">
              <Figure className="flex-1" value={total[0]} unit={total[1]} label={t("progress.total")} size={34} />
              <Figure className="flex-1" value={String(done.length)} label={t("progress.done")} size={34} />
            </View>
          </Panel>
          <Panel className="mt-item">
            <Eyebrow className="mb-stack">{t("progress.days")}</Eyebrow>
            <MonthGrid marks={marks} tint={c.primary} onTint={c.primaryForeground} firstWeekday={prefs.firstWeekday} today={now} />
          </Panel>
          <T w="b" accessibilityRole="header" className="mt-group text-[22px] leading-[28px]">{t("progress.byExercise")}</T>
        </View>
      }
      renderItem={({ item }) => {
        const records = exerciseRecords(data, item.id);
        const best = heaviestSet(records);
        const next = overloadFor(data, item);
        if (!best) {
          return (
            <Pressable accessibilityRole="button" onPress={() => router.push(`/exercise/${item.id}`)} className="min-h-[64px] flex-row items-center gap-item rounded-card bg-card px-inset py-item active:opacity-80">
              <View className="flex-1">
                <T w="b">{item.name}</T>
                <T className="text-[15px] leading-[20px] text-muted-foreground">{t("progress.notDone")}</T>
              </View>
              <Icon sf="chevron.right" md="chevron_right" size={18} color={c.mutedForeground} />
            </Pressable>
          );
        }
        return (
          <Pressable accessibilityRole="button" accessibilityLabel={t("progress.rowA11y", { name: item.name, value: weight(records.best1RM) })} onPress={() => router.push(`/exercise/${item.id}`)} className="active:opacity-80">
            <Panel>
              <View className="flex-row items-start gap-item">
                <View className="flex-1">
                  {item.muscle ? <Eyebrow className="text-primary">{item.muscle}</Eyebrow> : null}
                  <T w="x" className="text-[22px] leading-[28px]">{item.name}</T>
                </View>
                <Icon sf="chevron.right" md="chevron_right" size={18} color={c.mutedForeground} />
              </View>
              <View className="mt-stack flex-row items-baseline gap-inline">
                <T w="x" className="text-[34px] leading-[40px]" style={{ fontVariant: ["tabular-nums"], letterSpacing: -0.5 }}>{wNum(best.weightKg)}</T>
                <T w="m" className="text-[15px] text-muted-foreground">{wUnit()}</T>
              </View>
              <T className="text-[15px] leading-[20px] text-muted-foreground">{t("progress.recordAt", { n: best.reps })}</T>
              <View className="mt-item min-h-[52px] flex-row items-center justify-between rounded-[18px] bg-primary px-inset">
                <Eyebrow className="text-primary-foreground">{t("record.1rm")}</Eyebrow>
                <T w="x" className="text-[20px] text-primary-foreground" style={{ fontVariant: ["tabular-nums"] }}>{weight(records.best1RM)}</T>
              </View>
              {next && prefs.suggestions ? <T w="m" className="mt-item text-[15px] leading-[20px] text-muted-foreground">{t("progress.nextTime", { target: `${weight(next.weightKg)} × ${next.reps}` })}</T> : null}
            </Panel>
          </Pressable>
        );
      }}
    />
  );
}
