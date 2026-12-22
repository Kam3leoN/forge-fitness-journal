import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { NumberField, WeightField } from "@/components/forms";
import { Chip, Eyebrow, Panel, SectionTitle, T } from "@/components/m3";
import { useData } from "@/lib/db/store";
import { estimate1RM, percentTable } from "@/lib/engine/pr";
import { weight, wNum, wUnit } from "@/lib/format";
import { t, tn } from "@/lib/i18n";
import { keyboardScrollProps } from "@/lib/motion";
import { usePrefs } from "@/lib/prefs";
import { usePushedContent } from "@/lib/screen";
import { exerciseRecords, exercisesByUse } from "@/lib/stats";

/** One-rep max from a set, and the load for each share of it. */
export default function OneRmScreen() {
  const data = useData();
  const prefs = usePrefs();
  const content = usePushedContent();
  const [weightKg, setWeightKg] = useState<number | null>(null);
  const [reps, setReps] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState("");

  const known = exercisesByUse(data)
    .map((exercise) => ({ exercise, best: exerciseRecords(data, exercise.id).best1RM }))
    .filter((e) => e.best > 0)
    .slice(0, 8);
  const max = weightKg && reps ? estimate1RM(weightKg, reps) : 0;
  // Loads round to a usual plate step in the user's unit: 2.5 kg, or 5 lb.
  const stepKg = prefs.weightUnit === "lb" ? 5 / 2.2046226218 : 2.5;
  const rows = percentTable(max, stepKg);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView className="flex-1 bg-background" contentContainerStyle={content} contentInsetAdjustmentBehavior="automatic" {...keyboardScrollProps}>
        <T className="text-muted-foreground">{t("onerm.intro")}</T>
        <View className="mt-inset flex-row gap-stack">
          <WeightField key={`w-${round}`} className="flex-1" label={t("onerm.weight")} value={weightKg} onCommit={setWeightKg} />
          <NumberField key={`r-${round}`} className="flex-1" integer label={t("onerm.reps")} value={reps} onCommit={setReps} />
        </View>

        {known.length > 0 ? (
          <View>
            <Eyebrow className="mb-stack mt-inset">{t("onerm.fromRecords")}</Eyebrow>
            <View className="flex-row flex-wrap gap-stack">
              {known.map(({ exercise, best }) => (
                <Chip
                  key={exercise.id}
                  label={exercise.name}
                  selected={picked === exercise.id}
                  onPress={() => {
                    setPicked(exercise.id);
                    setWeightKg(best);
                    setReps(1);
                    setRound(round + 1);
                  }}
                />
              ))}
            </View>
          </View>
        ) : null}

        <Panel className="mt-group" tone="tonal">
          <Eyebrow className="text-secondary-foreground">{t("onerm.result")}</Eyebrow>
          <View className="flex-row items-baseline gap-inline">
            <T w="x" className="text-[56px] leading-[66px] text-secondary-foreground" style={{ letterSpacing: -1.5, fontVariant: ["tabular-nums"] }}>{max ? wNum(max) : "–"}</T>
            <T w="sb" className="text-[22px] text-secondary-foreground">{wUnit()}</T>
          </View>
          <T className="text-[15px] leading-[20px] text-secondary-foreground">{max ? t("onerm.formula") : t("onerm.empty")}</T>
        </Panel>

        {rows.length > 0 ? (
          <View>
            <SectionTitle>{t("onerm.table")}</SectionTitle>
            <View className="rounded-card bg-card px-inset">
              {rows.map((row, i) => (
                <View key={row.percent} className={i === 0 ? "min-h-[52px] flex-row items-center" : "min-h-[52px] flex-row items-center border-t-hairline border-border"}>
                  <T w="b" className="w-[72px]" style={{ fontVariant: ["tabular-nums"] }}>{`${row.percent} %`}</T>
                  <T w="b" className="flex-1" style={{ fontVariant: ["tabular-nums"] }}>{weight(row.weight)}</T>
                  <T className="text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>{tn("reps", row.reps)}</T>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
