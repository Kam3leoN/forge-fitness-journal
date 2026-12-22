import { router } from "expo-router";
import { ScrollView, View } from "react-native";

import { Eyebrow, InfoRow, Panel, Pill, SectionTitle, T } from "@/components/m3";
import { latest } from "@/lib/body";
import { useData } from "@/lib/db/store";
import { bmi, bmiBand, type BmiBand, idealWeight, toHealthy } from "@/lib/engine/bmi";
import { num, weight } from "@/lib/format";
import { t } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { usePushedContent } from "@/lib/screen";
import { cn } from "@/lib/utils";

// The scale runs from BMI 15 to 40; each band takes its share of it.
const BANDS: { band: BmiBand; from: number; to: number; className: string }[] = [
  { band: "under", from: 15, to: 18.5, className: "bg-accent" },
  { band: "healthy", from: 18.5, to: 25, className: "bg-primary" },
  { band: "over", from: 25, to: 30, className: "bg-secondary" },
  { band: "obese", from: 30, to: 40, className: "bg-destructive" },
];

/** Body mass index: where the last weigh-in stands, and the weights that are healthy and ideal for the height. */
export default function BmiScreen() {
  const data = useData();
  const content = usePushedContent();
  // Redraws the weights when the unit changes.
  usePrefs();
  const get = (id: string) => data.settings.find((s) => s.id === id)?.value;
  const heightCm = Number(get("heightCm")) || 0;
  const sex = get("sex") === "F" ? "F" : "H";
  const weightKg = latest(data.body, "weightKg").value;
  const value = weightKg ? bmi(weightKg, heightCm) : null;
  const ideal = idealWeight(heightCm, sex);

  if (value === null || !weightKg || !ideal) {
    return (
      <View className="flex-1 bg-background" style={content}>
        <Panel>
          <T w="b">{t("bmi.missingTitle")}</T>
          <T className="mt-inline text-muted-foreground">{t("bmi.missing")}</T>
          {heightCm ? null : <Pill className="mt-inset" label={t("bmi.addHeight")} onPress={() => router.push("/settings")} />}
          {weightKg ? null : <Pill className="mt-stack" variant={heightCm ? "filled" : "tonal"} label={t("bmi.addWeight")} onPress={() => router.push("/body")} />}
        </Panel>
      </View>
    );
  }

  const band = bmiBand(value);
  const gap = toHealthy(weightKg, heightCm);
  const marker = Math.min(1, Math.max(0, (value - 15) / 25));

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={content} contentInsetAdjustmentBehavior="automatic">
      <Panel>
        <Eyebrow>{t("bmi.current")}</Eyebrow>
        <View className="flex-row items-baseline gap-stack">
          <T w="x" className="text-[64px] leading-[76px]" style={{ letterSpacing: -2, fontVariant: ["tabular-nums"] }}>{num(Math.round(value * 10) / 10)}</T>
          <T w="b" className={cn("flex-1 text-[22px] leading-[28px]", band === "healthy" ? "text-primary" : band === "obese" ? "text-destructive" : "text-foreground")}>{t(`bmi.band.${band}`)}</T>
        </View>
        <T className="text-[15px] leading-[20px] text-muted-foreground">{t("bmi.from", { weight: weight(weightKg), height: heightCm })}</T>

        <View className="mt-inset" accessibilityLabel={t("bmi.scaleA11y", { bmi: num(Math.round(value * 10) / 10), band: t(`bmi.band.${band}`) })}>
          <View className="h-[20px] justify-center">
            <View className="h-[20px] w-[6px] rounded-full bg-foreground" style={{ position: "absolute", left: `${marker * 100}%`, marginLeft: -3 }} />
          </View>
          <View className="mt-inline h-[12px] flex-row gap-[3px]">
            {BANDS.map((b) => (
              <View key={b.band} className={cn("rounded-full", b.className)} style={{ flex: b.to - b.from }} />
            ))}
          </View>
          <View className="mt-inline flex-row">
            {BANDS.map((b) => (
              <T key={b.band} className="text-[11px] leading-[14px] text-muted-foreground" style={{ flex: b.to - b.from, fontVariant: ["tabular-nums"] }}>{num(b.from)}</T>
            ))}
          </View>
        </View>
      </Panel>

      <Panel className="mt-item" tone="tonal">
        <Eyebrow className="text-secondary-foreground">{t("bmi.target")}</Eyebrow>
        <T w="x" className="text-[28px] leading-[34px] text-secondary-foreground" style={{ letterSpacing: -0.5 }}>
          {gap === 0 ? t("bmi.inRange") : gap < 0 ? t("bmi.toLose", { weight: weight(-gap) }) : t("bmi.toGain", { weight: weight(gap) })}
        </T>
        <T className="text-[15px] leading-[20px] text-secondary-foreground">{t("bmi.targetText", { min: weight(ideal.minKg), max: weight(ideal.maxKg) })}</T>
      </Panel>

      <SectionTitle>{t("bmi.ideal")}</SectionTitle>
      <View className="rounded-card bg-card px-inset">
        <InfoRow first label={t("bmi.healthyRange")} value={`${weight(ideal.minKg)} – ${weight(ideal.maxKg)}`} detail={t("bmi.healthyDetail")} />
        <InfoRow label={t("bmi.idealWeight")} value={weight(ideal.idealKg)} detail={t("bmi.idealDetail")} />
        <InfoRow label={t("bmi.lorentz")} value={weight(ideal.lorentzKg)} detail={t(sex === "F" ? "bmi.lorentzF" : "bmi.lorentzH")} />
      </View>
      <T className="mt-item text-[15px] leading-[20px] text-muted-foreground">{t(get("sporty") === "1" ? "bmi.noteSporty" : "bmi.note")}</T>
      <Pill className="mt-inset self-start" variant="tonal" label={t("bmi.addWeight")} icon={{ sf: "plus", md: "add" }} onPress={() => router.push("/body")} />
    </ScrollView>
  );
}
