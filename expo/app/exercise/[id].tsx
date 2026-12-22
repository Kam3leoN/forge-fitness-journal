import { router, Stack, useLocalSearchParams } from "expo-router";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { NumberField } from "@/components/forms";
import { Eyebrow, Field, InfoRow, Panel, Pill, Scale, SectionTitle, T } from "@/components/m3";
import { SegmentedControl } from "@/components/native";
import { put, useData } from "@/lib/db/store";
import type { Exercise } from "@/lib/db/types";
import { dayLabel, num } from "@/lib/format";
import { keyboardScrollProps } from "@/lib/motion";
import { usePushedContent } from "@/lib/screen";
import { exerciseHistory, exerciseRecords, heaviestSet, oneRmTrend, overloadFor } from "@/lib/stats";

const REASON = { debut: "", charge: "Toutes tes séries ont atteint le haut de la fourchette : on monte la charge.", reps: "Même charge, une répétition de plus.", allegement: "Tu es passé sous la fourchette : on allège pour repartir proprement." };

export default function ExerciseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const content = usePushedContent();
  const exercise = data.exercises.find((e) => e.id === id);

  if (!exercise) {
    return (
      <View className="flex-1 items-center justify-center gap-item bg-background p-margin">
        <T className="text-center text-muted-foreground">Cet exercice n'existe plus.</T>
        <Pill label="Retour" onPress={() => router.back()} />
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
        {next ? (
          <Panel tone="primary">
            <Eyebrow className="text-primary-foreground">Prochaine surcharge</Eyebrow>
            <T w="x" className="text-[44px] leading-[52px] text-primary-foreground" style={{ letterSpacing: -1, fontVariant: ["tabular-nums"] }}>
              {`${num(next.weightKg)} kg × ${next.reps}`}
            </T>
            <T className="text-[15px] leading-[20px] text-primary-foreground">{REASON[next.reason]}</T>
          </Panel>
        ) : (
          <Panel>
            <T className="text-muted-foreground">Fais cet exercice une première fois : tes records et ta prochaine charge s'affichent ici.</T>
          </Panel>
        )}

        {best ? (
          <Panel className="mt-item">
            <Eyebrow>Records</Eyebrow>
            <InfoRow first label="Série la plus lourde" value={`${num(best.weightKg)} kg × ${best.reps}`} />
            <InfoRow label="Meilleur 1RM estimé" value={`${num(records.best1RM)} kg`} />
            <InfoRow label="Meilleur tonnage en séance" value={`${num(records.bestSessionTonnage)} kg`} />
            <InfoRow label="Meilleure densité" value={`${num(records.bestDensity)} kg/min`} />
            {byReps.map((row) => (
              <InfoRow key={row.reps} label={`Meilleur sur ${row.reps} reps`} value={`${num(row.weightKg)} kg`} detail={`${num(row.tonnageKg)} kg de tonnage`} />
            ))}
            <T className="mt-stack text-[15px] leading-[20px] text-muted-foreground">
              {`${history.length} ${history.length > 1 ? "séances" : "séance"} · ${setCount} séries · dernière ${dayLabel(new Date(history[history.length - 1].startedAt))}`}
            </T>
          </Panel>
        ) : null}

        {trend.length > 1 ? (
          <Panel className="mt-item">
            <Eyebrow>Progression du 1RM estimé</Eyebrow>
            <T w="x" className="text-[28px] leading-[34px]" style={{ fontVariant: ["tabular-nums"] }}>{`${num(trend[trend.length - 1].value)} kg`}</T>
            <View className="mt-item h-[96px] flex-row items-end gap-inline" accessibilityLabel={`1RM estimé sur les ${trend.length} dernières séances, de ${num(trend[0].value)} à ${num(trend[trend.length - 1].value)} kilos`}>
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

        <SectionTitle>Exercice</SectionTitle>
        <View className="gap-stack">
          <Field label="Nom" value={exercise.name} onChangeText={(name) => save({ name })} />
          <SegmentedControl
            options={[{ label: "Machine", value: "machine" }, { label: "Poids libre", value: "libre" }]}
            value={exercise.kind}
            onChange={(kind) => save({ kind })}
          />
          <Field label="Muscle" value={exercise.muscle} onChangeText={(muscle) => save({ muscle })} />
        </View>

        <SectionTitle>Progression</SectionTitle>
        <View className="gap-stack">
          <View className="flex-row gap-stack">
            <NumberField className="flex-1" integer label="Reps mini" value={exercise.repMin} onCommit={(v) => v && save({ repMin: v })} />
            <NumberField className="flex-1" integer label="Reps maxi" value={exercise.repMax} onCommit={(v) => v && save({ repMax: Math.max(v, exercise.repMin) })} />
          </View>
          <View className="flex-row gap-stack">
            <NumberField className="flex-1" label="Saut de charge" unit="kg" value={exercise.incrementKg} onCommit={(v) => v && save({ incrementKg: v })} />
            <NumberField className="flex-1" integer label="Repos de base" unit="s" value={exercise.restSec || null} onCommit={(v) => save({ restSec: v ?? 0 })} />
          </View>
          <T className="text-[13px] leading-[18px] text-muted-foreground">Sans repos de base, le minuteur le choisit selon tes répétitions.</T>
        </View>

        <SectionTitle>Réglages de machine</SectionTitle>
        <View className="gap-stack">
          <View className="flex-row gap-stack">
            <Field className="flex-1" label="Siège" value={exercise.seat} onChangeText={(seat) => save({ seat })} />
            <Field className="flex-1" label="Dossier" value={exercise.backrest} onChangeText={(backrest) => save({ backrest })} />
          </View>
          <Field label="Poignées et prise" value={exercise.grip} onChangeText={(grip) => save({ grip })} />
          <Field label="Amplitude" value={exercise.range} onChangeText={(range) => save({ range })} />
          <Field label="Autres réglages" value={exercise.machineNotes} onChangeText={(machineNotes) => save({ machineNotes })} multiline />
        </View>

        <SectionTitle>Observations corporelles</SectionTitle>
        <View className="gap-inset">
          <Scale label="Douleur ou gêne" value={exercise.pain} onChange={(pain) => save({ pain })} />
          <Scale label="Mobilité" value={exercise.mobility} onChange={(mobility) => save({ mobility })} />
          <Field label="Sensations" value={exercise.bodyNotes} onChangeText={(bodyNotes) => save({ bodyNotes })} multiline />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
