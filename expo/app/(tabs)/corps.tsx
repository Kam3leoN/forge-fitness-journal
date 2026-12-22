import { router } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";

import { Eyebrow, Figure, Icon, IconBtn, PageHeader, Panel, Pill, SectionTitle, T } from "@/components/m3";
import { latest, MEASURES } from "@/lib/body";
import { useData } from "@/lib/db/store";
import { formatDuration } from "@/lib/engine/time";
import { dayLabel, fromDayKey, num, weekdayShort } from "@/lib/format";
import { useTabContent } from "@/lib/screen";
import { useThemeColors } from "@/lib/theme";

function delta(value: number | null, previous: number | null): string {
  if (value === null || previous === null || value === previous) return "";
  const d = Math.round((value - previous) * 10) / 10;
  return `${d > 0 ? "+" : "−"}${num(Math.abs(d))}`;
}

export default function BodyScreen() {
  const data = useData();
  const content = useTabContent();
  const c = useThemeColors();
  const weight = latest(data.body, "weightKg");
  const get = (id: string) => data.settings.find((s) => s.id === id)?.value;
  const height = Number(get("heightCm")) || 0;
  const profile = [get("sex") === "F" ? "Femme" : get("sex") === "H" ? "Homme" : "", get("sporty") === "1" ? "sportif" : get("sporty") === "0" ? "non sportif" : "", height ? `${height} cm` : ""].filter(Boolean);
  const bmi = weight.value && height ? weight.value / (height / 100) ** 2 : 0;
  const nights = [...data.sleep].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7).reverse();
  const last = nights[nights.length - 1];
  const longest = Math.max(1, ...nights.map((n) => n.totalMin));
  const lastBody = [...data.body].sort((a, b) => b.date.localeCompare(a.date))[0];

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={content} contentInsetAdjustmentBehavior="automatic">
      <PageHeader
        icon={{ sf: "ruler", md: "straighten" }}
        eyebrow="Tes mesures"
        title="Corps"
        action={<IconBtn sf="plus" md="add" tone="filled" label="Nouvelles mesures" onPress={() => router.push("/body")} />}
      />

      <Panel>
        <Eyebrow>Poids</Eyebrow>
        <View className="flex-row items-end gap-inset">
          <View className="flex-1">
            <View className="flex-row items-baseline gap-inline">
              <T w="x" className="text-[56px] leading-[66px]" style={{ letterSpacing: -1.5, fontVariant: ["tabular-nums"] }}>{weight.value === null ? "–" : num(weight.value)}</T>
              <T w="sb" className="text-[22px] text-muted-foreground">kg</T>
            </View>
            <T className="text-[15px] leading-[20px] text-muted-foreground">
              {lastBody ? `pesé ${dayLabel(fromDayKey(lastBody.date))}${delta(weight.value, weight.previous) ? `, ${delta(weight.value, weight.previous)} kg` : ""}` : "Ajoute ton poids pour suivre ta courbe"}
            </T>
          </View>
          {bmi ? <Figure className="items-end" value={num(bmi)} label="IMC" size={22} /> : null}
        </View>
      </Panel>

      <Pressable accessibilityRole="button" accessibilityLabel="Modifier le profil" onPress={() => router.push("/settings")} className="mt-item min-h-[64px] flex-row items-center gap-item rounded-card bg-card px-inset active:opacity-80">
        <Icon sf="person" md="person" size={22} color={c.primary} />
        <View className="flex-1">
          <Eyebrow>Profil</Eyebrow>
          <T w="b">{profile.length ? profile.join(", ") : "Renseigner ton profil"}</T>
        </View>
        <Icon sf="chevron.right" md="chevron_right" size={18} color={c.mutedForeground} />
      </Pressable>

      <SectionTitle>Mensurations</SectionTitle>
      <View className="flex-row flex-wrap gap-stack">
        {MEASURES.map((m) => {
          const v = latest(data.body, m.key);
          const d = delta(v.value, v.previous);
          return (
            <View key={m.key} className="min-h-[84px] grow basis-[30%] rounded-[22px] bg-card px-item py-item">
              <T className="text-[13px] leading-[18px] text-muted-foreground">{m.label}</T>
              <View className="flex-row items-baseline gap-inline">
                <T w="b" className="text-[22px] leading-[28px]" style={{ fontVariant: ["tabular-nums"] }}>{v.value === null ? "–" : num(v.value)}</T>
                <T className="text-[13px] text-muted-foreground">cm</T>
              </View>
              {d ? <T w="m" className="text-[13px] leading-[18px] text-primary">{d}</T> : null}
            </View>
          );
        })}
      </View>

      <SectionTitle action={<IconBtn sf="plus" md="add" tone="tonal" label="Ajouter une nuit" onPress={() => router.push("/sleep")} />}>Sommeil</SectionTitle>
      {last ? (
        <Panel>
          <Eyebrow>{`Nuit ${dayLabel(fromDayKey(last.date)) === "aujourd'hui" ? "dernière" : `de ${dayLabel(fromDayKey(last.date))}`}`}</Eyebrow>
          <View className="flex-row items-end gap-inset">
            <View className="flex-1">
              <Figure value={formatDuration(last.totalMin)} size={34} />
              <T className="text-[15px] text-muted-foreground">{`${last.bedTime} → ${last.wakeTime}`}</T>
            </View>
            <View className="h-[72px] flex-1 flex-row items-end gap-inline" accessibilityLabel="Durée des sept dernières nuits">
              {nights.map((n) => (
                <View key={n.id} className="flex-1 items-center gap-inline">
                  <View className={n.totalMin >= 420 ? "w-full rounded-full bg-primary" : "w-full rounded-full bg-accent"} style={{ height: 8 + (n.totalMin / longest) * 44 }} />
                  <T className="text-[11px] leading-[14px] text-muted-foreground">{weekdayShort(fromDayKey(n.date).getDay()).slice(0, 1).toUpperCase()}</T>
                </View>
              ))}
            </View>
          </View>
        </Panel>
      ) : (
        <Panel>
          <T className="text-muted-foreground">Note ton coucher et ton lever : le temps de sommeil se calcule tout seul.</T>
          <Pill className="mt-inset" label="Ajouter une nuit" icon={{ sf: "moon.zzz", md: "bedtime" }} onPress={() => router.push("/sleep")} />
        </Panel>
      )}
    </ScrollView>
  );
}
