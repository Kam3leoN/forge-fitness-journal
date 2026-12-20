import { router } from "expo-router";
import { FlatList, Pressable, View } from "react-native";

import { Figure, Icon, T } from "@/components/m3";
import { useData } from "@/lib/db/store";
import { tonnage } from "@/lib/engine/pr";
import { num } from "@/lib/format";
import { useTabContent } from "@/lib/screen";
import { exerciseRecords, exercisesByUse, overloadFor } from "@/lib/stats";
import { useThemeColors } from "@/lib/theme";

export default function ProgressScreen() {
  const data = useData();
  const content = useTabContent();
  const c = useThemeColors();
  const exercises = exercisesByUse(data);
  const total = tonnage(data.sets);

  return (
    <FlatList
      className="flex-1 bg-background"
      data={exercises}
      keyExtractor={(e) => e.id}
      contentContainerStyle={content}
      contentInsetAdjustmentBehavior="automatic"
      ItemSeparatorComponent={() => <View className="h-stack" />}
      ListHeaderComponent={
        <View className="mb-group">
          <T w="x" accessibilityRole="header" className="text-[34px] leading-[41px]" style={{ letterSpacing: -0.5 }}>Progrès</T>
          <View className="mt-inset flex-row gap-inset">
            <Figure className="flex-1" value={num(Math.round(total / 100) / 10)} unit="t" label="soulevées en tout" size={34} />
            <Figure className="flex-1" value={String(data.sessions.filter((s) => s.endedAt).length)} label="séances terminées" size={34} />
          </View>
        </View>
      }
      renderItem={({ item }) => {
        const records = exerciseRecords(data, item.id);
        const next = overloadFor(data, item);
        return (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/exercise/${item.id}`)}
            className="min-h-[76px] flex-row items-center gap-item rounded-card bg-card px-inset py-item active:opacity-80"
          >
            <View className="flex-1">
              <T w="sb">{item.name}</T>
              <T className="text-[15px] leading-[20px] text-muted-foreground">
                {next ? `Prochaine fois ${num(next.weightKg)} kg × ${next.reps}` : "Pas encore fait"}
              </T>
            </View>
            {records.best1RM > 0 ? <Figure className="items-end" value={num(records.best1RM)} unit="kg" label="1RM estimé" size={22} /> : null}
            <Icon sf="chevron.right" md="chevron_right" size={18} color={c.mutedForeground} />
          </Pressable>
        );
      }}
    />
  );
}
