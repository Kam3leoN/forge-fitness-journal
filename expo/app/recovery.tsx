import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { NumberField } from "@/components/forms";
import { Chip, Field, Pill, Scale } from "@/components/m3";
import { DateField, SegmentedControl } from "@/components/native";
import { dayKey } from "@/lib/db/seed";
import { newId, put } from "@/lib/db/store";
import type { RecoveryEntry } from "@/lib/db/types";
import { fromKm, toKm } from "@/lib/engine/units";
import { dUnit } from "@/lib/format";
import { success } from "@/lib/haptics";
import { t } from "@/lib/i18n";
import { locale } from "@/lib/locale";
import { usePrefs } from "@/lib/prefs";
import { keyboardScrollProps } from "@/lib/motion";
import { usePushedContent } from "@/lib/screen";

const IDEAS: Record<"en" | "fr", Record<RecoveryEntry["kind"], string[]>> = {
  en: {
    recuperation: ["Stretching", "Walk", "Foam roller", "Sauna", "Cold bath"],
    decompression: ["Bar hang", "Inversion table", "Lying breathing", "Child's pose"],
  },
  fr: {
    recuperation: ["Étirements", "Marche", "Rouleau de massage", "Sauna", "Bain froid"],
    decompression: ["Suspension à la barre", "Table d'inversion", "Respiration allongé", "Posture de l'enfant"],
  },
};

export default function RecoveryForm() {
  const content = usePushedContent();
  const prefs = usePrefs();
  const ideas = IDEAS[locale.lang];
  const [date, setDate] = useState(() => new Date());
  const [kind, setKind] = useState<RecoveryEntry["kind"]>("recuperation");
  const [activity, setActivity] = useState(() => IDEAS[locale.lang].recuperation[0]);
  const [durationMin, setDuration] = useState<number | null>(15);
  const [soreness, setSoreness] = useState(2);
  const [energy, setEnergy] = useState(3);
  const [note, setNote] = useState("");
  const [distanceKm, setDistance] = useState<number | null>(null);

  const save = () => {
    put("recovery", { id: newId("r"), date: dayKey(date), kind, activity: activity.trim() || ideas[kind][0], durationMin: durationMin ?? 0, soreness, energy, note: note.trim(), distanceKm });
    success();
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView className="flex-1 bg-background" contentContainerStyle={content} contentInsetAdjustmentBehavior="automatic" {...keyboardScrollProps}>
        <View className="gap-item">
          <SegmentedControl
            options={[{ label: t("rec.recuperation"), value: "recuperation" }, { label: t("rec.decompression"), value: "decompression" }]}
            value={kind}
            onChange={(k) => {
              setKind(k);
              setActivity(ideas[k][0]);
            }}
          />
          <View className="rounded-card bg-card px-inset py-stack">
            <DateField label={t("common.day")} value={date} onChange={setDate} />
          </View>
          <Field label={t("rec.what")} value={activity} onChangeText={setActivity} />
          <View className="flex-row flex-wrap gap-stack">
            {ideas[kind].map((idea) => (
              <Chip key={idea} label={idea} selected={idea === activity} onPress={() => setActivity(idea)} />
            ))}
          </View>
          <View className="flex-row gap-stack">
            <NumberField className="flex-1" integer label={t("rec.duration")} unit="min" value={durationMin} onCommit={setDuration} />
            <NumberField key={prefs.distanceUnit} className="flex-1" label={t("rec.distance")} unit={dUnit()} value={distanceKm === null ? null : fromKm(distanceKm, prefs.distanceUnit)} onCommit={(v) => setDistance(v ? toKm(v, prefs.distanceUnit) : null)} />
          </View>
          <Scale label={t("rec.soreness")} value={soreness} onChange={setSoreness} />
          <Scale label={t("rec.energy")} value={energy} onChange={setEnergy} />
          <Field label={t("rec.noteField")} value={note} onChangeText={setNote} multiline />
        </View>
        <Pill className="mt-group" size="lg" label={t("common.save")} icon={{ sf: "checkmark", md: "check" }} onPress={save} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
