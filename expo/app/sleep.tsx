import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { Pill, T } from "@/components/m3";
import { DateField } from "@/components/native";
import { dayKey } from "@/lib/db/seed";
import { newId, put, useData } from "@/lib/db/store";
import { formatDuration, parseClock, sleepDuration } from "@/lib/engine/time";
import { clock } from "@/lib/format";
import { success } from "@/lib/haptics";
import { t } from "@/lib/i18n";
import { usePushedContent } from "@/lib/screen";

function at(text: string): Date {
  const minutes = parseClock(text) ?? 0;
  const d = new Date();
  d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return d;
}

export default function SleepForm() {
  const data = useData();
  const content = usePushedContent();
  // Les heures partent de la dernière nuit notée.
  const previous = [...data.sleep].sort((a, b) => b.date.localeCompare(a.date))[0];
  const [date, setDate] = useState(() => new Date());
  const [bed, setBed] = useState(() => at(previous?.bedTime ?? "23:00"));
  const [wake, setWake] = useState(() => at(previous?.wakeTime ?? "07:00"));
  const total = sleepDuration(clock(bed), clock(wake));

  const save = () => {
    const key = dayKey(date);
    // Une seule nuit par jour : la nouvelle remplace l'ancienne.
    const existing = data.sleep.find((s) => s.date === key);
    put("sleep", { id: existing?.id ?? newId("sl"), date: key, bedTime: clock(bed), wakeTime: clock(wake), totalMin: total });
    success();
    router.back();
  };

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={content} contentInsetAdjustmentBehavior="automatic">
      <T w="m" className="text-[15px] text-muted-foreground">{t("sleep.total")}</T>
      <T w="x" className="text-[64px] leading-[76px]" style={{ letterSpacing: -2, fontVariant: ["tabular-nums"] }}>{formatDuration(total)}</T>
      <View className="mt-inset rounded-card bg-card px-inset py-stack">
        <DateField label={t("sleep.wakeDay")} value={date} onChange={setDate} />
        <DateField label={t("sleep.bed")} mode="time" value={bed} onChange={setBed} />
        <DateField label={t("sleep.wake")} mode="time" value={wake} onChange={setWake} />
      </View>
      <Pill className="mt-group" size="lg" label={t("sleep.save")} icon={{ sf: "checkmark", md: "check" }} onPress={save} />
    </ScrollView>
  );
}
