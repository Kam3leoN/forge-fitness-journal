import { router, Stack, useLocalSearchParams } from "expo-router";
import { ScrollView, View } from "react-native";

import { Eyebrow, Panel, Pill, T } from "@/components/m3";
import { useToast } from "@/components/ui/Toast";
import { setSetting, useData } from "@/lib/db/store";
import { catalog } from "@/lib/engine/catalog";
import { programById } from "@/lib/engine/programs";
import { t, tn } from "@/lib/i18n";
import { locale } from "@/lib/locale";
import { usePrefs } from "@/lib/prefs";
import { followProgram, programText, stopProgram } from "@/lib/programs";
import { usePushedContent } from "@/lib/screen";

/** One program: its days and what each holds, and the button that follows it. */
export default function ProgramScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const prefs = usePrefs();
  const content = usePushedContent();
  const toast = useToast();
  const program = programById(id);
  if (!program) {
    return (
      <View className="flex-1 items-center justify-center gap-item bg-background p-margin">
        <T className="text-center text-muted-foreground">{t("programs.gone")}</T>
        <Pill label={t("nav.programs")} onPress={() => router.replace("/programs")} />
      </View>
    );
  }
  const active = prefs.program === program.id;
  const builtIn = new Map(catalog(locale.lang).map((e) => [e.id, e.name]));
  const nameOf = (exerciseId: string) => data.exercises.find((e) => e.id === exerciseId)?.name ?? builtIn.get(exerciseId) ?? "";

  const follow = () => {
    followProgram(program.id);
    toast.show({ message: t("programs.followed", { name: programText(program.name) }) });
    router.dismissTo("/");
  };
  const stop = () => {
    const at = prefs.programAt;
    stopProgram();
    toast.show({
      message: t("programs.stopped"),
      action: {
        label: t("common.undo"),
        onPress: () => {
          setSetting("program", program.id);
          setSetting("programAt", String(at));
        },
      },
    });
  };

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={content} contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen options={{ title: t("nav.program") }} />
      <Eyebrow className="text-primary">{`${t(`programs.group.${program.group}`)} · ${t(`programs.level.${program.level}`)}`}</Eyebrow>
      <T w="x" accessibilityRole="header" className="text-[28px] leading-[34px]" style={{ letterSpacing: -0.5 }}>{programText(program.name)}</T>
      <T className="mt-stack text-muted-foreground">{t("programs.rotation", { days: tn("days", program.days.length) })}</T>
      {active ? (
        <View className="mt-inset gap-stack">
          <T w="b" className="text-primary">{t("programs.currentLong", { n: Math.min(prefs.programAt, program.days.length - 1) + 1 })}</T>
          <Pill variant="tonal" label={t("programs.stop")} onPress={stop} />
        </View>
      ) : (
        <Pill className="mt-inset" size="lg" label={t("programs.follow")} icon={{ sf: "checkmark", md: "check" }} onPress={follow} />
      )}

      <View className="mt-group gap-item">
        {program.days.map((day, i) => (
          <Panel key={i}>
            <Eyebrow>{t("programs.day", { n: i + 1 })}</Eyebrow>
            <T w="b" accessibilityRole="header" className="text-[22px] leading-[28px]">{programText(day.name)}</T>
            {day.cardio ? (
              <T className="mt-stack text-muted-foreground">{`${day.cardio.minutes} min · ${programText(day.cardio.note)}`}</T>
            ) : (
              <View className="mt-stack">
                {day.items.map((item, at) => (
                  <View key={item.exerciseId} className={at === 0 ? "min-h-[44px] flex-row items-center gap-item" : "min-h-[44px] flex-row items-center gap-item border-t-hairline border-border"}>
                    <T className="flex-1">{nameOf(item.exerciseId)}</T>
                    <T w="b" style={{ fontVariant: ["tabular-nums"] }}>{`${item.sets} × ${item.repMin === item.repMax ? item.repMin : `${item.repMin}–${item.repMax}`}`}</T>
                  </View>
                ))}
              </View>
            )}
          </Panel>
        ))}
      </View>
    </ScrollView>
  );
}
