import { router } from "expo-router";
import { FlatList, Pressable, View } from "react-native";

import { Icon, IconBtn, NavRow, Panel, Pill, T } from "@/components/m3";
import { useData } from "@/lib/db/store";
import { t, tn } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { createRoutine, routineItems, startRoutine } from "@/lib/routines";
import { usePushedContent } from "@/lib/screen";
import { useThemeColors } from "@/lib/theme";

/** The user's routines: open one to change it, or start a session from it. */
export default function RoutinesScreen() {
  const data = useData();
  const prefs = usePrefs();
  const content = usePushedContent();
  const c = useThemeColors();
  const routines = [...data.routines].sort((a, b) => a.name.localeCompare(b.name));
  const create = () => router.push(`/routine/${createRoutine(t("routines.newName", { n: data.routines.length + 1 }))}`);

  return (
    <FlatList
      className="flex-1 bg-background"
      data={routines}
      keyExtractor={(r) => r.id}
      contentContainerStyle={content}
      contentInsetAdjustmentBehavior="automatic"
      ItemSeparatorComponent={() => <View className="h-stack" />}
      ListHeaderComponent={
        <View className="mb-inset">
          <T className="text-muted-foreground">{t("routines.intro")}</T>
          {routines.length > 0 ? <Pill className="mt-inset" label={t("routines.new")} icon={{ sf: "plus", md: "add" }} onPress={create} /> : null}
        </View>
      }
      ListEmptyComponent={
        <Panel>
          <T className="text-muted-foreground">{t("routines.empty")}</T>
          <Pill className="mt-inset" label={t("routines.new")} icon={{ sf: "plus", md: "add" }} onPress={create} />
        </Panel>
      }
      ListFooterComponent={
        <NavRow
          className="mt-group"
          icon={{ sf: "camera", md: "photo_camera" }}
          label={t("nav.scan")}
          detail={prefs.ai ? t("routines.scanDetail") : t("routines.scanOff")}
          onPress={() => router.push(prefs.ai ? "/scan" : "/ai")}
        />
      }
      renderItem={({ item }) => {
        const items = routineItems(data, item.id);
        const names = items.map((i) => data.exercises.find((e) => e.id === i.exerciseId)?.name).filter(Boolean).join(", ");
        return (
          <View className="min-h-[76px] flex-row items-center gap-stack rounded-card bg-card py-stack pl-inset pr-stack">
            <Pressable accessibilityRole="button" accessibilityLabel={t("routines.openA11y", { name: item.name })} onPress={() => router.push(`/routine/${item.id}`)} className="min-h-[52px] flex-1 flex-row items-center gap-item active:opacity-70">
              <View className="flex-1">
                <T w="b">{item.name}</T>
                <T numberOfLines={2} className="text-[15px] leading-[20px] text-muted-foreground">{items.length ? `${tn("exercises", items.length)} · ${names}` : t("routines.noExercise")}</T>
              </View>
              <Icon sf="chevron.right" md="chevron_right" size={18} color={c.mutedForeground} />
            </Pressable>
            <IconBtn sf="play.fill" md="play_arrow" tone="filled" disabled={items.length === 0} label={t("routines.startA11y", { name: item.name })} onPress={() => router.push(`/session/${startRoutine(item.id)}`)} />
          </View>
        );
      }}
    />
  );
}
