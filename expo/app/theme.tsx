import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";

import { Chip, Eyebrow, Field, Icon, Panel, Pill, SectionTitle, T } from "@/components/m3";
import { SegmentedControl } from "@/components/native";
import { setSetting } from "@/lib/db/store";
import { DEFAULT_SEED, isHex, SEEDS, VARIANTS } from "@/lib/engine/scheme";
import { tick } from "@/lib/haptics";
import { t } from "@/lib/i18n";
import { keyboardScrollProps } from "@/lib/motion";
import { usePrefs } from "@/lib/prefs";
import { usePushedContent } from "@/lib/screen";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const ROLES = [
  { name: "primary", bg: "bg-primary", fg: "text-primary-foreground" },
  { name: "container", bg: "bg-secondary", fg: "text-secondary-foreground" },
  { name: "tertiary", bg: "bg-accent", fg: "text-accent-foreground" },
  { name: "surface", bg: "bg-muted", fg: "text-foreground" },
  { name: "error", bg: "bg-destructive", fg: "text-destructive-foreground" },
] as const;

/** The app's colors: light or dark, the source color, the Material variant and the contrast (Material Color Utilities, 2025 spec). */
export default function ThemeScreen() {
  const prefs = usePrefs();
  const content = usePushedContent();
  const c = useThemeColors();
  const [hex, setHex] = useState(prefs.themeSeed);
  const custom = !SEEDS.some((s) => s === prefs.themeSeed);

  const own = prefs.themeVariant === "featness";
  // Featness's own palette ignores the source color and the contrast: choosing one moves to a generated palette.
  const generate = () => {
    if (own) setSetting("themeVariant", "vibrant");
  };
  const pick = (seed: string) => {
    setHex(seed);
    setSetting("themeSeed", seed);
    generate();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView className="flex-1 bg-background" contentContainerStyle={content} contentInsetAdjustmentBehavior="automatic" {...keyboardScrollProps}>
        <Eyebrow className="mb-stack">{t("theme.appearance")}</Eyebrow>
        <SegmentedControl
          options={[{ label: t("theme.mode.system"), value: "system" }, { label: t("theme.mode.light"), value: "light" }, { label: t("theme.mode.dark"), value: "dark" }]}
          value={prefs.themeMode}
          onChange={(v) => setSetting("themeMode", v)}
        />

        <SectionTitle>{t("theme.source")}</SectionTitle>
        <View className="flex-row flex-wrap gap-item">
          {SEEDS.map((seed) => {
            const selected = !own && prefs.themeSeed === seed;
            return (
              <Pressable
                key={seed}
                accessibilityRole="button"
                accessibilityLabel={t("theme.colorA11y", { hex: seed })}
                accessibilityState={{ selected }}
                onPress={() => {
                  tick();
                  pick(seed);
                }}
                className={cn("h-[56px] w-[56px] items-center justify-center rounded-full border-4 active:opacity-70", selected ? "border-foreground" : "border-transparent")}
                style={{ backgroundColor: seed }}
              >
                {selected ? <Icon sf="checkmark" md="check" size={22} color={c.background} /> : null}
              </Pressable>
            );
          })}
        </View>
        <Field
          className="mt-item"
          label={t("theme.hex")}
          value={hex}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={7}
          placeholder="#3b55d0"
          onChangeText={(text) => {
            setHex(text);
            if (isHex(text)) {
              setSetting("themeSeed", text.trim().toLowerCase());
              generate();
            }
          }}
        />
        <T className="mt-stack text-[13px] leading-[18px] text-muted-foreground">{own ? t("theme.ownHint") : custom ? t("theme.customOn", { hex: prefs.themeSeed }) : t("theme.hexHint")}</T>

        <SectionTitle>{t("theme.variant")}</SectionTitle>
        <View className="flex-row flex-wrap gap-stack">
          {VARIANTS.map((variant) => (
            <Chip key={variant} label={t(`theme.variant.${variant}`)} selected={prefs.themeVariant === variant} onPress={() => setSetting("themeVariant", variant)} />
          ))}
        </View>

        <SectionTitle>{t("theme.contrast")}</SectionTitle>
        <SegmentedControl
          options={[{ label: t("theme.contrast.0"), value: "0" }, { label: t("theme.contrast.0.5"), value: "0.5" }, { label: t("theme.contrast.1"), value: "1" }]}
          value={String(prefs.themeContrast) as "0" | "0.5" | "1"}
          onChange={(v) => {
            setSetting("themeContrast", v);
            if (v !== "0") generate();
          }}
        />

        <SectionTitle>{t("theme.preview")}</SectionTitle>
        <Panel>
          <View className="flex-row flex-wrap gap-stack">
            {ROLES.map((role) => (
              <View key={role.name} className={cn("min-h-[56px] grow basis-[30%] justify-center rounded-[18px] px-item", role.bg)}>
                <T w="sb" className={cn("text-[13px] leading-[18px]", role.fg)}>{t(`theme.role.${role.name}`)}</T>
              </View>
            ))}
          </View>
          <T w="x" className="mt-inset text-[28px] leading-[34px]">Featness</T>
          <T className="text-muted-foreground">{t("theme.previewText")}</T>
          <View className="mt-item flex-row gap-stack">
            <Pill className="flex-1" label={t("common.start")} onPress={() => undefined} />
            <Pill className="flex-1" variant="tonal" label={t("common.save")} onPress={() => undefined} />
          </View>
        </Panel>
        <T className="mt-item text-[13px] leading-[18px] text-muted-foreground">{t("theme.spec")}</T>

        <Pill
          className="mt-group self-start"
          variant="text"
          label={t("theme.reset")}
          onPress={() => {
            setHex(DEFAULT_SEED);
            setSetting("themeSeed", DEFAULT_SEED);
            setSetting("themeVariant", "featness");
            setSetting("themeContrast", "0");
          }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
