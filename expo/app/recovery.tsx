import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { NumberField } from "@/components/forms";
import { Chip, Field, Pill, Scale } from "@/components/m3";
import { DateField, SegmentedControl } from "@/components/native";
import { dayKey } from "@/lib/db/seed";
import { newId, put } from "@/lib/db/store";
import type { RecoveryEntry } from "@/lib/db/types";
import { success } from "@/lib/haptics";
import { keyboardScrollProps } from "@/lib/motion";
import { usePushedContent } from "@/lib/screen";

const IDEAS: Record<RecoveryEntry["kind"], string[]> = {
  recuperation: ["Étirements", "Marche", "Rouleau de massage", "Sauna", "Bain froid"],
  decompression: ["Suspension à la barre", "Table d'inversion", "Respiration allongé", "Posture de l'enfant"],
};

export default function RecoveryForm() {
  const content = usePushedContent();
  const [date, setDate] = useState(() => new Date());
  const [kind, setKind] = useState<RecoveryEntry["kind"]>("recuperation");
  const [activity, setActivity] = useState("Étirements");
  const [durationMin, setDuration] = useState<number | null>(15);
  const [soreness, setSoreness] = useState(2);
  const [energy, setEnergy] = useState(3);
  const [note, setNote] = useState("");

  const save = () => {
    put("recovery", { id: newId("r"), date: dayKey(date), kind, activity: activity.trim() || IDEAS[kind][0], durationMin: durationMin ?? 0, soreness, energy, note: note.trim() });
    success();
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView className="flex-1 bg-background" contentContainerStyle={content} contentInsetAdjustmentBehavior="automatic" {...keyboardScrollProps}>
        <View className="gap-item">
          <SegmentedControl
            options={[{ label: "Récupération", value: "recuperation" }, { label: "Décompression", value: "decompression" }]}
            value={kind}
            onChange={(k) => {
              setKind(k);
              setActivity(IDEAS[k][0]);
            }}
          />
          <View className="rounded-card bg-card px-inset py-stack">
            <DateField label="Jour" value={date} onChange={setDate} />
          </View>
          <Field label="Ce que tu as fait" value={activity} onChangeText={setActivity} />
          <View className="flex-row flex-wrap gap-stack">
            {IDEAS[kind].map((idea) => (
              <Chip key={idea} label={idea} selected={idea === activity} onPress={() => setActivity(idea)} />
            ))}
          </View>
          <NumberField integer label="Durée" unit="min" value={durationMin} onCommit={setDuration} />
          <Scale label="Courbatures" value={soreness} onChange={setSoreness} />
          <Scale label="Énergie" value={energy} onChange={setEnergy} />
          <Field label="Note" value={note} onChangeText={setNote} multiline />
        </View>
        <Pill className="mt-group" size="lg" label="Enregistrer" icon={{ sf: "checkmark", md: "check" }} onPress={save} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
