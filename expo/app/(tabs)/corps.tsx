import { router } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";

import { Eyebrow, Figure, Icon, IconBtn, PageHeader, Panel, Pill, SectionTitle, T } from "@/components/m3";
import { latest, MEASURES } from "@/lib/body";
import { useData } from "@/lib/db/store";
import { formatDuration } from "@/lib/engine/time";
import { fromKg } from "@/lib/engine/units";
import { dayLabel, fromDayKey, isToday, num, weekdayShort, wNum, wUnit } from "@/lib/format";
import { t } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { useTabContent } from "@/lib/screen";
import { useThemeColors } from "@/lib/theme";

function delta(value: number | null, previous: number | null, scale = (v: number) => v): string {
  if (value === null || previous === null || value === previous) return "";
  const d = Math.round((scale(value) - scale(previous)) * 10) / 10;
  if (d === 0) return "";
  return `${d > 0 ? "+" : "−"}${num(Math.abs(d))}`;
}

export default function BodyScreen() {
  const data = useData();
  const content = useTabContent();
  const c = useThemeColors();
  const prefs = usePrefs();
  const weightDelta = (v: number | null, p: number | null) => delta(v, p, (kg) => fromKg(kg, prefs.weightUnit));
  const weight = latest(data.body, "weightKg");
  const get = (id: string) => data.settings.find((s) => s.id === id)?.value;
  const height = Number(get("heightCm")) || 0;
  const profile = [prefs.name, get("sex") === "F" ? t("body.woman") : get("sex") === "H" ? t("body.man") : "", get("sporty") === "1" ? t("body.sporty") : get("sporty") === "0" ? t("body.notSporty") : "", height ? `${height} cm` : ""].filter(Boolean);
  const bmi = weight.value && height ? weight.value / (height / 100) ** 2 : 0;
  const nights = [...data.sleep].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7).reverse();
  const last = nights[nights.length - 1];
  const longest = Math.max(1, ...nights.map((n) => n.totalMin));
  const lastBody = [...data.body].sort((a, b) => b.date.localeCompare(a.date))[0];

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={content} contentInsetAdjustmentBehavior="automatic">
      <PageHeader
        icon={{ sf: "ruler", md: "straighten" }}
        eyebrow={t("body.eyebrow")}
        title={t("body.title")}
        action={<IconBtn sf="plus" md="add" tone="filled" label={t("body.new")} onPress={() => router.push("/body")} />}
      />

      <Panel>
        <Eyebrow>{t("body.weight")}</Eyebrow>
        <View className="flex-row items-end gap-inset">
          <View className="flex-1">
            <View className="flex-row items-baseline gap-inline">
              <T w="x" className="text-[56px] leading-[66px]" style={{ letterSpacing: -1.5, fontVariant: ["tabular-nums"] }}>{weight.value === null ? "–" : wNum(weight.value)}</T>
              <T w="sb" className="text-[22px] text-muted-foreground">{wUnit()}</T>
            </View>
            <T className="text-[15px] leading-[20px] text-muted-foreground">
              {lastBody ? `${t("body.weighed", { day: dayLabel(fromDayKey(lastBody.date)) })}${weightDelta(weight.value, weight.previous) ? `, ${weightDelta(weight.value, weight.previous)} ${wUnit()}` : ""}` : t("body.addWeight")}
            </T>
          </View>
          {bmi ? <Figure className="items-end" value={num(bmi)} label={t("body.bmi")} size={22} /> : null}
        </View>
      </Panel>

      <Pressable accessibilityRole="button" accessibilityLabel={t("body.editProfile")} onPress={() => router.push("/settings")} className="mt-item min-h-[64px] flex-row items-center gap-item rounded-card bg-card px-inset active:opacity-80">
        <Icon sf="person" md="person" size={22} color={c.primary} />
        <View className="flex-1">
          <Eyebrow>{t("body.profile")}</Eyebrow>
          <T w="b">{profile.length ? profile.join(", ") : t("body.fillProfile")}</T>
        </View>
        <Icon sf="chevron.right" md="chevron_right" size={18} color={c.mutedForeground} />
      </Pressable>

      <SectionTitle>{t("body.measures")}</SectionTitle>
      <View className="flex-row flex-wrap gap-stack">
        {MEASURES.map((m) => {
          const v = latest(data.body, m.key);
          const d = delta(v.value, v.previous);
          return (
            <View key={m.key} className="min-h-[84px] grow basis-[30%] rounded-[22px] bg-card px-item py-item">
              <T className="text-[13px] leading-[18px] text-muted-foreground">{t(`measure.${m.key}`)}</T>
              <View className="flex-row items-baseline gap-inline">
                <T w="b" className="text-[22px] leading-[28px]" style={{ fontVariant: ["tabular-nums"] }}>{v.value === null ? "–" : num(v.value)}</T>
                <T className="text-[13px] text-muted-foreground">cm</T>
              </View>
              {d ? <T w="m" className="text-[13px] leading-[18px] text-primary">{d}</T> : null}
            </View>
          );
        })}
      </View>

      <SectionTitle action={<IconBtn sf="plus" md="add" tone="tonal" label={t("sleep.add")} onPress={() => router.push("/sleep")} />}>{t("sleep.title")}</SectionTitle>
      {last ? (
        <Panel>
          <Eyebrow>{isToday(fromDayKey(last.date)) ? t("sleep.lastNight") : t("sleep.nightOf", { day: dayLabel(fromDayKey(last.date)) })}</Eyebrow>
          <View className="flex-row items-end gap-inset">
            <View className="flex-1">
              <Figure value={formatDuration(last.totalMin)} size={34} />
              <T className="text-[15px] text-muted-foreground">{`${last.bedTime} → ${last.wakeTime}`}</T>
            </View>
            <View className="h-[72px] flex-1 flex-row items-end gap-inline" accessibilityLabel={t("sleep.a11y")}>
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
          <T className="text-muted-foreground">{t("sleep.hint")}</T>
          <Pill className="mt-inset" label={t("sleep.add")} icon={{ sf: "moon.zzz", md: "bedtime" }} onPress={() => router.push("/sleep")} />
        </Panel>
      )}
    </ScrollView>
  );
}
