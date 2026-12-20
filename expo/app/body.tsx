import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { NumberField } from "@/components/forms";
import { Pill, SectionTitle } from "@/components/m3";
import { DateField } from "@/components/native";
import { latest, type Measure, MEASURES } from "@/lib/body";
import { dayKey } from "@/lib/db/seed";
import { newId, put, useData } from "@/lib/db/store";
import type { BodyEntry } from "@/lib/db/types";
import { success } from "@/lib/haptics";
import { keyboardScrollProps } from "@/lib/motion";
import { usePushedContent } from "@/lib/screen";

export default function BodyForm() {
  const data = useData();
  const content = usePushedContent();
  const [date, setDate] = useState(() => new Date());
  // Les champs partent des dernières valeurs : on ne retape que ce qui a changé.
  const [values, setValues] = useState<Record<Measure, number | null>>(() => {
    const start = { weightKg: latest(data.body, "weightKg").value } as Record<Measure, number | null>;
    for (const m of MEASURES) start[m.key] = latest(data.body, m.key).value;
    return start;
  });
  const set = (key: Measure) => (v: number | null) => setValues((old) => ({ ...old, [key]: v }));

  const save = () => {
    const entry: BodyEntry = { id: newId("b"), date: dayKey(date), ...values };
    put("body", entry);
    success();
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView className="flex-1 bg-background" contentContainerStyle={content} contentInsetAdjustmentBehavior="automatic" {...keyboardScrollProps}>
        <View className="rounded-card bg-card px-inset py-stack">
          <DateField label="Jour" value={date} onChange={setDate} />
        </View>
        <NumberField className="mt-item" label="Poids" unit="kg" value={values.weightKg} onCommit={set("weightKg")} />
        <SectionTitle>Mensurations</SectionTitle>
        <View className="flex-row flex-wrap gap-stack">
          {MEASURES.map((m) => (
            <NumberField key={m.key} className="grow basis-[45%]" label={m.label} unit="cm" value={values[m.key]} onCommit={set(m.key)} />
          ))}
        </View>
        <Pill className="mt-group" size="lg" label="Enregistrer" icon={{ sf: "checkmark", md: "check" }} onPress={save} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
