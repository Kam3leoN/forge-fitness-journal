import { router, Stack, useLocalSearchParams } from "expo-router";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { NumberField } from "@/components/forms";
import { Field, Figure, Pill, Scale, SectionTitle, T } from "@/components/m3";
import { SegmentedControl } from "@/components/native";
import { put, useData } from "@/lib/db/store";
import type { Exercise } from "@/lib/db/types";
import { num } from "@/lib/format";
import { keyboardScrollProps } from "@/lib/motion";
import { usePushedContent } from "@/lib/screen";
import { exerciseRecords, overloadFor } from "@/lib/stats";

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
  const byReps = Object.entries(records.bestByReps).map(([reps, best]) => ({ reps: Number(reps), ...best })).sort((a, b) => a.reps - b.reps);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={{ title: exercise.name }} />
      <ScrollView className="flex-1 bg-background" contentContainerStyle={content} contentInsetAdjustmentBehavior="automatic" {...keyboardScrollProps}>
        {next ? (
          <View className="rounded-hero bg-secondary p-margin">
            <T w="m" className="text-[15px] text-secondary-foreground">Prochaine surcharge</T>
            <T w="x" className="text-[44px] leading-[52px] text-secondary-foreground" style={{ letterSpacing: -1, fontVariant: ["tabular-nums"] }}>
              {`${num(next.weightKg)} kg × ${next.reps}`}
            </T>
            <T className="text-[15px] leading-[20px] text-secondary-foreground">{REASON[next.reason]}</T>
          </View>
        ) : (
          <T className="text-muted-foreground">Fais cet exercice une première fois : tes records et ta prochaine charge s'affichent ici.</T>
        )}

        {records.best1RM > 0 ? (
          <View>
            <SectionTitle>Records</SectionTitle>
            <View className="flex-row gap-inset">
              <Figure className="flex-1" value={num(records.best1RM)} unit="kg" label="1RM estimé" />
              <Figure className="flex-1" value={num(records.bestSessionTonnage)} unit="kg" label="meilleur tonnage" />
              <Figure className="flex-1" value={num(records.bestDensity)} unit="kg/min" label="densité" />
            </View>
            <View className="mt-inset rounded-card bg-card px-inset">
              {byReps.map((row, i) => (
                <View key={row.reps} className={i > 0 ? "min-h-[48px] flex-row items-center border-t-hairline border-border" : "min-h-[48px] flex-row items-center"}>
                  <T className="flex-1 text-muted-foreground">{`Sur ${row.reps} reps`}</T>
                  <T w="sb" style={{ fontVariant: ["tabular-nums"] }}>{`${num(row.weightKg)} kg`}</T>
                  <T className="w-[96px] text-right text-[15px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>{`${num(row.tonnageKg)} kg`}</T>
                </View>
              ))}
            </View>
          </View>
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
