import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, ScrollView, View } from "react-native";

import { Chip, Icon, T } from "@/components/m3";
import { type ProgramGroup, PROGRAM_GROUPS, PROGRAMS } from "@/lib/engine/programs";
import { t, tn } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { programText } from "@/lib/programs";
import { usePushedContent } from "@/lib/screen";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** The program library: pick one to see its days, then follow it. */
export default function ProgramsScreen() {
  const prefs = usePrefs();
  const content = usePushedContent();
  const c = useThemeColors();
  const [group, setGroup] = useState<ProgramGroup | "all">("all");
  const shown = PROGRAMS.filter((p) => group === "all" || p.group === group);

  return (
    <FlatList
      className="flex-1 bg-background"
      data={shown}
      keyExtractor={(p) => p.id}
      contentContainerStyle={content}
      contentInsetAdjustmentBehavior="automatic"
      ItemSeparatorComponent={() => <View className="h-stack" />}
      ListHeaderComponent={
        <View className="mb-inset">
          <T className="text-muted-foreground">{t("programs.intro")}</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-inset" contentContainerStyle={{ gap: 8 }}>
            <Chip label={t("programs.all")} selected={group === "all"} onPress={() => setGroup("all")} />
            {PROGRAM_GROUPS.map((g) => (
              <Chip key={g} label={t(`programs.group.${g}`)} selected={group === g} onPress={() => setGroup(g)} />
            ))}
          </ScrollView>
        </View>
      }
      renderItem={({ item }) => {
        const active = prefs.program === item.id;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={programText(item.name)}
            onPress={() => router.push(`/program/${item.id}`)}
            className={cn("min-h-[72px] flex-row items-center gap-item rounded-card px-inset py-item active:opacity-80", active ? "bg-secondary" : "bg-card")}
          >
            <View className="flex-1">
              <T w="b" className={active ? "text-secondary-foreground" : "text-foreground"}>{programText(item.name)}</T>
              <T className={cn("text-[15px] leading-[20px]", active ? "text-secondary-foreground" : "text-muted-foreground")}>
                {`${tn("days", item.days.length)} · ${t(`programs.level.${item.level}`)}${active ? ` · ${t("programs.current")}` : ""}`}
              </T>
            </View>
            <Icon sf="chevron.right" md="chevron_right" size={18} color={active ? c.secondaryForeground : c.mutedForeground} />
          </Pressable>
        );
      }}
    />
  );
}
