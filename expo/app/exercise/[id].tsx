import { router, Stack, useLocalSearchParams } from "expo-router";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { NumberField, WeightField } from "@/components/forms";
import { Eyebrow, Field, InfoRow, Panel, Pill, Scale, SectionTitle, T } from "@/components/m3";
import { SegmentedControl } from "@/components/native";
import { put, useData } from "@/lib/db/store";
import type { Exercise } from "@/lib/db/types";
import { dayLabel, weight } from "@/lib/format";
import { t, tn } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { keyboardScrollProps } from "@/lib/motion";
import { usePushedContent } from "@/lib/screen";
import { exerciseHistory, exerciseRecords, heaviestSet, oneRmTrend, overloadFor } from "@/lib/stats";


export default function ExerciseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const content = usePushedContent();
  const prefs = usePrefs();
  const exercise = data.exercises.find((e) => e.id === id);

  if (!exercise) {
    return (
      <View className="flex-1 items-center justify-center gap-item bg-background p-margin">
        <T className="text-center text-muted-foreground">{t("exercise.gone")}</T>
        <Pill label={t("common.back")} onPress={() => router.back()} />
      </View>
    );
  }

  const save = (patch: Partial<Exercise>) => put("exercises", { ...exercise, ...patch });
  const records = exerciseRecords(data, exercise.id);
  const next = overloadFor(data, exercise);
  const best = heaviestSet(records);
  const history = exerciseHistory(data, exercise.id);
  const trend = oneRmTrend(data, exercise.id).slice(-10);
  const trendMax = Math.max(1, ...trend.map((t) => t.value));
  const trendMin = Math.min(...trend.map((t) => t.value));
  const setCount = history.reduce((n, h) => n + h.sets.length, 0);
  const byReps = Object.entries(records.bestByReps).map(([reps, best]) => ({ reps: Number(reps), ...best })).sort((a, b) => a.reps - b.reps);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={{ title: exercise.name }} />
      <ScrollView className="flex-1 bg-background" contentContainerStyle={content} contentInsetAdjustmentBehavior="automatic" {...keyboardScrollProps}>
        {next && prefs.suggestions ? (
          <Panel tone="primary">
            <Eyebrow className="text-primary-foreground">{t("exercise.next")}</Eyebrow>
            <T w="x" className="text-[44px] leading-[52px] text-primary-foreground" style={{ letterSpacing: -1, fontVariant: ["tabular-nums"] }}>
              {`${weight(next.weightKg)} × ${next.reps}`}
            </T>
            <T className="text-[15px] leading-[20px] text-primary-foreground">{next.reason === "debut" ? "" : t(`reasonLong.${next.reason}`)}</T>
          </Panel>
        ) : !best ? (
          <Panel>
            <T className="text-muted-foreground">{t("exercise.firstTime")}</T>
          </Panel>
        ) : null}

        {best ? (
          <Panel className="mt-item">
            <Eyebrow>{t("exercise.records")}</Eyebrow>
            <InfoRow first label={t("exercise.heaviest")} value={`${weight(best.weightKg)} × ${best.reps}`} />
            <InfoRow label={t("exercise.best1rm")} value={weight(records.best1RM)} />
            <InfoRow label={t("exercise.bestTonnage")} value={weight(records.bestSessionTonnage)} />
            <InfoRow label={t("exercise.bestDensity")} value={`${weight(records.bestDensity)}/min`} />
            {byReps.map((row) => (
              <InfoRow key={row.reps} label={t("exercise.bestAt", { n: row.reps })} value={weight(row.weightKg)} detail={t("exercise.tonnageDetail", { weight: weight(row.tonnageKg) })} />
            ))}
            <T className="mt-stack text-[15px] leading-[20px] text-muted-foreground">
              {t("exercise.summary", { sessions: tn("sessions", history.length), sets: tn("sets", setCount), day: dayLabel(new Date(history[history.length - 1].startedAt)) })}
            </T>
          </Panel>
        ) : null}

        {trend.length > 1 ? (
          <Panel className="mt-item">
            <Eyebrow>{t("exercise.trend")}</Eyebrow>
            <T w="x" className="text-[28px] leading-[34px]" style={{ fontVariant: ["tabular-nums"] }}>{weight(trend[trend.length - 1].value)}</T>
            <View className="mt-item h-[96px] flex-row items-end gap-inline" accessibilityLabel={t("exercise.trendA11y", { n: trend.length, from: weight(trend[0].value), to: weight(trend[trend.length - 1].value) })}>
              {trend.map((t) => (
                <View key={t.startedAt} className="flex-1 rounded-full bg-primary" style={{ height: 16 + ((t.value - trendMin) / Math.max(1, trendMax - trendMin)) * 80 }} />
              ))}
            </View>
            <View className="mt-stack flex-row justify-between">
              <T className="text-[13px] text-muted-foreground">{dayLabel(new Date(trend[0].startedAt))}</T>
              <T className="text-[13px] text-muted-foreground">{dayLabel(new Date(trend[trend.length - 1].startedAt))}</T>
            </View>
          </Panel>
        ) : null}

        <SectionTitle>{t("common.exercise")}</SectionTitle>
        <View className="gap-stack">
          <Field label={t("exercise.name")} value={exercise.name} onChangeText={(name) => save({ name })} />
          <SegmentedControl
            options={[{ label: t("exercise.machine"), value: "machine" }, { label: t("exercise.free"), value: "libre" }, { label: t("exercise.body"), value: "corps" }]}
            value={exercise.kind}
            onChange={(kind) => save({ kind })}
          />
          <Field label={t("exercise.muscle")} value={exercise.muscle} onChangeText={(muscle) => save({ muscle })} />
        </View>

        <SectionTitle>{t("exercise.progression")}</SectionTitle>
        <View className="gap-stack">
          <View className="flex-row gap-stack">
            <NumberField className="flex-1" integer label={t("exercise.repMin")} value={exercise.repMin} onCommit={(v) => v && save({ repMin: v })} />
            <NumberField className="flex-1" integer label={t("exercise.repMax")} value={exercise.repMax} onCommit={(v) => v && save({ repMax: Math.max(v, exercise.repMin) })} />
          </View>
          <View className="flex-row gap-stack">
            <WeightField className="flex-1" label={t("exercise.increment")} value={exercise.incrementKg} onCommit={(v) => v && save({ incrementKg: v })} />
            <NumberField className="flex-1" integer label={t("exercise.baseRest")} unit="s" value={exercise.restSec || null} onCommit={(v) => save({ restSec: v ?? 0 })} />
          </View>
          <T className="text-[13px] leading-[18px] text-muted-foreground">{t("exercise.restHint")}</T>
        </View>

        <SectionTitle>{t("exercise.machineSettings")}</SectionTitle>
        <View className="gap-stack">
          <View className="flex-row gap-stack">
            <Field className="flex-1" label={t("exercise.seat")} value={exercise.seat} onChangeText={(seat) => save({ seat })} />
            <Field className="flex-1" label={t("exercise.backrest")} value={exercise.backrest} onChangeText={(backrest) => save({ backrest })} />
          </View>
          <Field label={t("exercise.grip")} value={exercise.grip} onChangeText={(grip) => save({ grip })} />
          <Field label={t("exercise.range")} value={exercise.range} onChangeText={(range) => save({ range })} />
          <Field label={t("exercise.otherSettings")} value={exercise.machineNotes} onChangeText={(machineNotes) => save({ machineNotes })} multiline />
        </View>

        <SectionTitle>{t("exercise.bodyNotes")}</SectionTitle>
        <View className="gap-inset">
          <Scale label={t("exercise.pain")} value={exercise.pain} onChange={(pain) => save({ pain })} />
          <Scale label={t("exercise.mobility")} value={exercise.mobility} onChange={(mobility) => save({ mobility })} />
          <Field label={t("exercise.feel")} value={exercise.bodyNotes} onChangeText={(bodyNotes) => save({ bodyNotes })} multiline />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
