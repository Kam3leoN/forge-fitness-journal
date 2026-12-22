import { router } from "expo-router";
import { FlatList, Pressable, View } from "react-native";

import { Eyebrow, Figure, Icon, PageHeader, Panel, T } from "@/components/m3";
import { useNow } from "@/components/native";
import { type DayMark, dayKey, MonthGrid } from "@/components/ui/MonthGrid";
import { useData } from "@/lib/db/store";
import { tonnage } from "@/lib/engine/pr";
import { num, tonnes } from "@/lib/format";
import { useTabContent } from "@/lib/screen";
import { exerciseRecords, exercisesByUse, heaviestSet, overloadFor, sessionStats } from "@/lib/stats";
import { useThemeColors } from "@/lib/theme";

export default function ProgressScreen() {
  const data = useData();
  const content = useTabContent();
  const c = useThemeColors();
  const now = useNow("minute");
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
  for (const [key, kg] of perDay) marks[key] = { level: kg > top * 0.66 ? 3 : kg > top * 0.33 ? 2 : 1, label: `séance, ${tonnes(kg)}` };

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
          <PageHeader icon={{ sf: "chart.line.uptrend.xyaxis", md: "trending_up" }} eyebrow="Tes records" title="Progrès" />
          <Panel>
            <View className="flex-row gap-inset">
              <Figure className="flex-1" value={num(Math.round(tonnage(data.sets) / 100) / 10)} unit="t" label="soulevées en tout" size={34} />
              <Figure className="flex-1" value={String(done.length)} label="séances terminées" size={34} />
            </View>
          </Panel>
          <Panel className="mt-item">
            <Eyebrow className="mb-stack">Jours de séance</Eyebrow>
            <MonthGrid marks={marks} tint={c.primary} onTint={c.primaryForeground} firstWeekday={1} today={now} />
          </Panel>
          <T w="b" accessibilityRole="header" className="mt-group text-[22px] leading-[28px]">Par exercice</T>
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
                <T className="text-[15px] leading-[20px] text-muted-foreground">Pas encore fait</T>
              </View>
              <Icon sf="chevron.right" md="chevron_right" size={18} color={c.mutedForeground} />
            </Pressable>
          );
        }
        return (
          <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, 1RM estimé ${num(records.best1RM)} kilos`} onPress={() => router.push(`/exercise/${item.id}`)} className="active:opacity-80">
            <Panel>
              <View className="flex-row items-start gap-item">
                <View className="flex-1">
                  {item.muscle ? <Eyebrow className="text-primary">{item.muscle}</Eyebrow> : null}
                  <T w="x" className="text-[22px] leading-[28px]">{item.name}</T>
                </View>
                <Icon sf="chevron.right" md="chevron_right" size={18} color={c.mutedForeground} />
              </View>
              <View className="mt-stack flex-row items-baseline gap-inline">
                <T w="x" className="text-[34px] leading-[40px]" style={{ fontVariant: ["tabular-nums"], letterSpacing: -0.5 }}>{num(best.weightKg)}</T>
                <T w="m" className="text-[15px] text-muted-foreground">kg</T>
              </View>
              <T className="text-[15px] leading-[20px] text-muted-foreground">{`Record sur ${best.reps} reps`}</T>
              <View className="mt-item min-h-[52px] flex-row items-center justify-between rounded-[18px] bg-primary px-inset">
                <Eyebrow className="text-primary-foreground">1RM estimé</Eyebrow>
                <T w="x" className="text-[20px] text-primary-foreground" style={{ fontVariant: ["tabular-nums"] }}>{`${num(records.best1RM)} kg`}</T>
              </View>
              {next ? <T w="m" className="mt-item text-[15px] leading-[20px] text-muted-foreground">{`Prochaine fois ${num(next.weightKg)} kg × ${next.reps}`}</T> : null}
            </Panel>
          </Pressable>
        );
      }}
    />
  );
}
