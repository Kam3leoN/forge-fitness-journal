import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";

import { Chip, Pill, SectionTitle, T } from "@/components/m3";
import { DateField } from "@/components/native";
import { newId, put, useData } from "@/lib/db/store";
import { nextOccurrence, type Slot, usualSlots } from "@/lib/engine/time";
import { clock, dayLabel, weekdayShort } from "@/lib/format";
import { t } from "@/lib/i18n";
import { usePushedContent } from "@/lib/screen";

/** L'occurrence du créneau la plus proche de maintenant, passée ou à venir. */
function nearest(slot: Slot, now: Date): Date {
  const next = nextOccurrence(slot, now);
  const previous = new Date(next);
  previous.setDate(previous.getDate() - 7);
  return now.getTime() - previous.getTime() < next.getTime() - now.getTime() ? previous : next;
}

export default function NewSession() {
  const data = useData();
  const content = usePushedContent();
  const [now] = useState(() => new Date());
  const [when, setWhen] = useState(now);
  const open = data.sessions.find((s) => !s.endedAt);
  // Un créneau devient habituel à partir de deux séances terminées au même moment de la semaine.
  const slots = usualSlots(data.sessions.filter((s) => s.endedAt).map((s) => new Date(s.startedAt))).filter((s) => s.count > 1);

  // Une séance déjà ouverte se reprend ; on n'en commence pas une deuxième.
  useEffect(() => {
    if (open) router.replace(`/session/${open.id}`);
  }, [open]);

  const start = () => {
    const id = newId("s");
    put("sessions", { id, startedAt: when.toISOString(), endedAt: null, note: "" });
    router.replace(`/session/${id}`);
  };

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={content} contentInsetAdjustmentBehavior="automatic">
      <T w="x" className="text-[34px] leading-[41px]" style={{ letterSpacing: -0.5 }}>
        {`${dayLabel(when, now)} ${clock(when)}`}
      </T>
      <View className="mt-inset rounded-card bg-card px-inset py-stack">
        <DateField label={t("common.day")} value={when} onChange={setWhen} />
        <DateField label={t("common.time")} mode="time" value={when} onChange={setWhen} />
      </View>

      <SectionTitle>{t("new.slots")}</SectionTitle>
      <View className="flex-row flex-wrap gap-stack">
        <Chip label={t("new.now")} selected={when.getTime() === now.getTime()} onPress={() => setWhen(now)} />
        {slots.map((slot) => {
          const at = nearest(slot, now);
          return (
            <Chip
              key={`${slot.weekday}-${slot.minutes}`}
              label={`${weekdayShort(slot.weekday)} ${clock(at)}`}
              selected={when.getTime() === at.getTime()}
              onPress={() => setWhen(at)}
            />
          );
        })}
      </View>

      <Pill className="mt-group" size="lg" label={t("new.start")} icon={{ sf: "play", md: "play_arrow" }} onPress={start} />
    </ScrollView>
  );
}
