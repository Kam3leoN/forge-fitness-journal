import type { AndroidSymbol, SFSymbol } from "expo-symbols";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BirthFields, BirthTimeField, NumberField, WeightField } from "@/components/forms";
import { Logo } from "@/components/Logo";
import { Eyebrow, Field, Icon, Pill, T } from "@/components/m3";
import { SegmentedControl, Toggle } from "@/components/native";
import { HealthPermissionCard, NotificationPermissionCard } from "@/components/PermissionCard";
import { dayKey } from "@/lib/db/seed";
import { clearSamples, newId, put, setSetting } from "@/lib/db/store";
import { PROGRAMS } from "@/lib/engine/programs";
import { success, tick } from "@/lib/haptics";
import { HealthConnect } from "@/lib/health";
import { t, tn } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { followProgram, programText } from "@/lib/programs";
import { readable } from "@/lib/layout";
import { keyboardScrollProps } from "@/lib/motion";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const STEPS = 6;

function Point({ sf, md, title, text }: { sf: SFSymbol; md: AndroidSymbol; title: string; text: string }) {
  const c = useThemeColors();
  return (
    <View className="flex-row items-center gap-item rounded-card bg-card p-inset">
      <View className="h-[52px] w-[52px] items-center justify-center rounded-[18px] bg-secondary">
        <Icon sf={sf} md={md} size={24} color={c.secondaryForeground} />
      </View>
      <View className="flex-1">
        <T w="b">{title}</T>
        <T className="text-[15px] leading-[20px] text-muted-foreground">{text}</T>
      </View>
    </View>
  );
}

function Choice({ title, text, selected, onPress, compact }: { title: string; text: string; selected: boolean; onPress: () => void; compact?: boolean }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="radio"
      aria-checked={selected}
      onPress={() => {
        tick();
        onPress();
      }}
      className={cn("flex-row items-center gap-item rounded-card active:opacity-80", compact ? "min-h-[64px] px-inset py-stack" : "min-h-[84px] p-inset", selected ? "bg-secondary" : "bg-card")}
    >
      <View className="flex-1">
        <T w="b" className={selected ? "text-secondary-foreground" : "text-foreground"}>{title}</T>
        <T className={cn("text-[15px] leading-[20px]", selected ? "text-secondary-foreground" : "text-muted-foreground")}>{text}</T>
      </View>
      {selected ? <Icon sf="checkmark.circle" md="check_circle" size={28} color={c.secondaryForeground} /> : null}
    </Pressable>
  );
}

/** Le premier lancement : ce que fait Featness, le profil, les autorisations, puis le départ. */
export function Onboarding() {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [lastName, setLastName] = useState("");
  const [birth, setBirth] = useState("");
  const [birthTime, setBirthTime] = useState("");
  const [program, setProgram] = useState("");
  const [sex, setSex] = useState<"H" | "F">("H");
  const [sporty, setSporty] = useState(false);
  const [heightCm, setHeight] = useState<number | null>(null);
  const [weightKg, setWeight] = useState<number | null>(null);
  const [samples, setSamples] = useState(true);
  const { themeMode } = usePrefs();
  const last = step === STEPS - 1;

  const finish = async () => {
    if (!samples) await clearSamples();
    if (name.trim()) setSetting("name", name.trim());
    if (lastName.trim()) setSetting("lastName", lastName.trim());
    if (birth) setSetting("birthDate", birth);
    if (birth && birthTime) setSetting("birthTime", birthTime);
    if (program) followProgram(program);
    setSetting("sex", sex);
    setSetting("sporty", sporty ? "1" : "0");
    if (heightCm) setSetting("heightCm", String(heightCm));
    if (weightKg) {
      put("body", {
        id: newId("b"), date: dayKey(new Date()), weightKg, neckCm: null, chestCm: null, armCm: null, forearmCm: null,
        wristCm: null, waistCm: null, hipsCm: null, thighCm: null, calfCm: null,
      });
    }
    success();
    setSetting("onboarded", "1");
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View className="flex-1 bg-background">
        <View style={{ ...readable, paddingTop: insets.top + space.inset, paddingHorizontal: space.margin }}>
          <View className="flex-row items-center gap-stack" accessibilityLabel={t("ob.step", { n: step + 1, total: STEPS })}>
            {Array.from({ length: STEPS }, (_, i) => (
              <View key={i} className={cn("h-[6px] flex-1 rounded-full", i <= step ? "bg-primary" : "bg-muted")} />
            ))}
          </View>
        </View>

        <ScrollView
          key={step}
          className="flex-1"
          contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.group, paddingBottom: space.group }}
          {...keyboardScrollProps}
        >
          {step === 0 ? (
            <View>
              <Logo size={96} label={t("ob.icon")} />
              <T w="x" accessibilityRole="header" className="mt-inset text-[56px] leading-[64px] text-primary" style={{ letterSpacing: -1.5 }}>Featness</T>
              <T className="mt-stack text-[22px] leading-[28px]">{t("ob.tagline")}</T>
              <View className="mt-group gap-stack">
                <Point sf="dumbbell" md="fitness_center" title={t("ob.p1")} text={t("ob.p1Text")} />
                <Point sf="chart.line.uptrend.xyaxis" md="trending_up" title={t("ob.p2")} text={t("ob.p2Text")} />
                <Point sf="lock" md="lock" title={t("ob.p3")} text={t("ob.p3Text")} />
              </View>
            </View>
          ) : null}

          {step === 1 ? (
            <View>
              <Eyebrow className="text-primary">{t("ob.step", { n: 2, total: STEPS })}</Eyebrow>
              <T w="x" accessibilityRole="header" className="text-[34px] leading-[40px]" style={{ letterSpacing: -0.5 }}>{t("ob.nameTitle")}</T>
              <T className="mt-stack text-muted-foreground">{t("ob.nameHint")}</T>
              <Field className="mt-inset" big label={t("profile.name")} value={name} onChangeText={setName} autoCapitalize="words" autoComplete="given-name" returnKeyType="next" />
              <Field className="mt-stack" label={t("profile.lastName")} value={lastName} onChangeText={setLastName} autoCapitalize="words" autoComplete="family-name" returnKeyType="next" />
              <T w="b" accessibilityRole="header" className="mt-group text-[22px] leading-[28px]">{t("ob.birth")}</T>
              <T className="mb-inset mt-inline text-muted-foreground">{t("ob.birthHint")}</T>
              <BirthFields value={birth} onChange={setBirth} />
              <View className="mt-stack">
                <BirthTimeField value={birthTime} onChange={setBirthTime} />
              </View>
              <T w="b" accessibilityRole="header" className="mt-group text-[22px] leading-[28px]">{t("ob.profile")}</T>
              <T className="mt-inline text-muted-foreground">{t("ob.profileHint")}</T>
              <View className="mt-inset gap-item">
                <SegmentedControl options={[{ label: t("profile.man"), value: "H" }, { label: t("profile.woman"), value: "F" }]} value={sex} onChange={setSex} />
                <View className="rounded-card bg-card px-inset py-stack">
                  <Toggle label={t("profile.sporty")} detail={t("profile.sportyDetail")} value={sporty} onChange={setSporty} />
                </View>
                <View className="flex-row gap-stack">
                  <NumberField className="flex-1" integer label={t("profile.height")} unit="cm" value={heightCm} onCommit={setHeight} />
                  <WeightField className="flex-1" label={t("body.weight")} value={weightKg} onCommit={setWeight} />
                </View>
              </View>
            </View>
          ) : null}

          {step === 2 ? (
            <View>
              <Eyebrow className="text-primary">{t("ob.step", { n: 3, total: STEPS })}</Eyebrow>
              <T w="x" accessibilityRole="header" className="text-[34px] leading-[40px]" style={{ letterSpacing: -0.5 }}>{t("ob.themeTitle")}</T>
              <T className="mt-stack text-muted-foreground">{t("ob.themeHint")}</T>
              <View className="mt-group gap-stack" accessibilityRole="radiogroup">
                <Choice title={t("theme.mode.light")} text={t("ob.themeLight")} selected={themeMode === "light"} onPress={() => setSetting("themeMode", "light")} />
                <Choice title={t("theme.mode.dark")} text={t("ob.themeDark")} selected={themeMode === "dark"} onPress={() => setSetting("themeMode", "dark")} />
                <Choice title={t("theme.mode.system")} text={t("ob.themeSystem")} selected={themeMode === "system"} onPress={() => setSetting("themeMode", "system")} />
              </View>
            </View>
          ) : null}

          {step === 3 ? (
            <View>
              <Eyebrow className="text-primary">{t("ob.step", { n: 4, total: STEPS })}</Eyebrow>
              <T w="x" accessibilityRole="header" className="text-[34px] leading-[40px]" style={{ letterSpacing: -0.5 }}>{t("ob.permissions")}</T>
              <T className="mt-stack text-muted-foreground">{t("ob.permHint")}</T>
              <View className="mt-group gap-stack">
                <NotificationPermissionCard />
                {HealthConnect ? <HealthPermissionCard /> : null}
                <Point sf="tray" md="inbox" title={t("ob.storage")} text={t("ob.storageText")} />
                <Point sf="square.and.arrow.up" md="share" title={t("ob.export")} text={t("ob.exportText")} />
              </View>
            </View>
          ) : null}

          {step === 4 ? (
            <View>
              <Eyebrow className="text-primary">{t("ob.step", { n: 5, total: STEPS })}</Eyebrow>
              <T w="x" accessibilityRole="header" className="text-[34px] leading-[40px]" style={{ letterSpacing: -0.5 }}>{t("ob.programTitle")}</T>
              <T className="mt-stack text-muted-foreground">{t("ob.programHint")}</T>
              <View className="mt-group gap-stack" accessibilityRole="radiogroup">
                <Choice compact title={t("ob.programLater")} text={t("ob.programLaterText")} selected={program === ""} onPress={() => setProgram("")} />
                {PROGRAMS.map((p) => (
                  <Choice key={p.id} compact title={programText(p.name)} text={`${tn("days", p.days.length)} · ${t(`programs.level.${p.level}`)}`} selected={program === p.id} onPress={() => setProgram(p.id)} />
                ))}
              </View>
            </View>
          ) : null}

          {step === 5 ? (
            <View>
              <Eyebrow className="text-primary">{t("ob.step", { n: 6, total: STEPS })}</Eyebrow>
              <T w="x" accessibilityRole="header" className="text-[34px] leading-[40px]" style={{ letterSpacing: -0.5 }}>{t("ob.go")}</T>
              <T className="mt-stack text-muted-foreground">{t("ob.goHint")}</T>
              <View className="mt-group gap-stack" accessibilityRole="radiogroup">
                <Choice title={t("ob.samples")} text={t("ob.samplesText")} selected={samples} onPress={() => setSamples(true)} />
                <Choice title={t("ob.blank")} text={t("ob.blankText")} selected={!samples} onPress={() => setSamples(false)} />
              </View>
            </View>
          ) : null}
        </ScrollView>

        <View style={{ ...readable, paddingHorizontal: space.margin, paddingBottom: insets.bottom + space.inset, paddingTop: space.stack }} className="flex-row gap-stack">
          {step > 0 ? <Pill variant="tonal" size="lg" label={t("common.back")} onPress={() => setStep(step - 1)} /> : null}
          <Pill
            className="flex-1"
            size="lg"
            label={last ? t("common.start") : t("common.continue")}
            icon={last ? { sf: "checkmark", md: "check" } : { sf: "arrow.right", md: "arrow_forward" }}
            onPress={() => (last ? void finish() : setStep(step + 1))}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
