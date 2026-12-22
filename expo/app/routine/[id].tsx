import { router, useLocalSearchParams } from "expo-router";
import { FlatList, KeyboardAvoidingView, Platform, View } from "react-native";

import { Chip, Eyebrow, Field, IconBtn, Panel, Pill, T } from "@/components/m3";
import { Stepper } from "@/components/native";
import { useToast } from "@/components/ui/Toast";
import { put, remove, useData } from "@/lib/db/store";
import { mmss } from "@/lib/format";
import { t } from "@/lib/i18n";
import { keyboardScrollProps } from "@/lib/motion";
import { addToRoutine, deleteRoutine, moveInRoutine, restoreRoutine, routineItems, startRoutine } from "@/lib/routines";
import { usePushedContent } from "@/lib/screen";
import { exercisesByUse } from "@/lib/stats";

/** One routine: its name, its exercises in order with their sets, and the button that starts a session from it. */
export default function RoutineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const content = usePushedContent();
  const toast = useToast();
  const routine = data.routines.find((r) => r.id === id);

  if (!routine) {
    return (
      <View className="flex-1 bg-background" style={content}>
        <Panel>
          <T className="text-muted-foreground">{t("routines.gone")}</T>
          <Pill className="mt-inset" label={t("nav.routines")} onPress={() => router.replace("/routines")} />
        </Panel>
      </View>
    );
  }

  const items = routineItems(data, routine.id);
  const used = new Set(items.map((i) => i.exerciseId));
  const others = exercisesByUse(data).filter((e) => !used.has(e.id));

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={content}
        contentInsetAdjustmentBehavior="automatic"
        ItemSeparatorComponent={() => <View className="h-stack" />}
        {...keyboardScrollProps}
        ListHeaderComponent={
          <View className="mb-inset">
            <Field big label={t("routines.name")} value={routine.name} onChangeText={(name) => put("routines", { ...routine, name })} autoCapitalize="sentences" />
            <Pill className="mt-item" size="lg" disabled={items.length === 0} label={t("routines.start")} icon={{ sf: "play.fill", md: "play_arrow" }} onPress={() => router.replace(`/session/${startRoutine(routine.id)}`)} />
          </View>
        }
        ListEmptyComponent={<T className="text-muted-foreground">{t("routines.addFirst")}</T>}
        ListFooterComponent={
          <View className="mt-group">
            <Eyebrow className="mb-stack">{t("routines.add")}</Eyebrow>
            {others.length > 0 ? (
              <View className="flex-row flex-wrap gap-stack">
                {others.map((exercise) => (
                  <Chip key={exercise.id} label={exercise.name} onPress={() => addToRoutine(routine.id, exercise)} />
                ))}
              </View>
            ) : (
              <T className="text-muted-foreground">{t("routines.allAdded")}</T>
            )}
            <Pill
              className="mt-group self-start"
              variant="danger"
              label={t("routines.delete")}
              onPress={() => {
                const saved = deleteRoutine(routine);
                router.back();
                toast.show({ message: t("routines.deleted", { name: routine.name }), action: { label: t("common.undo"), onPress: () => restoreRoutine(saved) } });
              }}
            />
          </View>
        }
        renderItem={({ item, index }) => {
          const exercise = data.exercises.find((e) => e.id === item.exerciseId);
          const name = exercise?.name ?? t("routines.unknown");
          const reps = item.repMax > item.repMin ? `${item.repMin}–${item.repMax}` : String(item.repMin);
          return (
            <View className="rounded-card bg-card px-inset py-stack">
              <View className="flex-row items-center gap-stack">
                <View className="flex-1">
                  <T w="b">{name}</T>
                  <T className="text-[15px] leading-[20px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                    {[t("scan.detail", { sets: item.sets, reps }), item.restSec ? t("scan.rest", { rest: mmss(item.restSec) }) : ""].filter(Boolean).join(" · ")}
                  </T>
                </View>
                <IconBtn sf="arrow.up" md="arrow_upward" tone="plain" disabled={index === 0} label={t("routines.upA11y", { name })} onPress={() => moveInRoutine(routine.id, item.id, -1)} />
                <IconBtn sf="arrow.down" md="arrow_downward" tone="plain" disabled={index === items.length - 1} label={t("routines.downA11y", { name })} onPress={() => moveInRoutine(routine.id, item.id, 1)} />
                <IconBtn
                  sf="xmark"
                  md="close"
                  tone="plain"
                  label={t("scan.removeA11y", { name })}
                  onPress={() => {
                    remove("routineItems", item.id);
                    toast.show({ message: t("routines.removed", { name }), action: { label: t("common.undo"), onPress: () => put("routineItems", item) } });
                  }}
                />
              </View>
              <Stepper label={t("routines.sets")} value={item.sets} min={1} max={12} onChange={(sets) => put("routineItems", { ...item, sets })} />
            </View>
          );
        }}
      />
    </KeyboardAvoidingView>
  );
}
