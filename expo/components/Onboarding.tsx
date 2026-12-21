import { Image } from "expo-image";
import type { AndroidSymbol, SFSymbol } from "expo-symbols";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { NumberField } from "@/components/forms";
import { Eyebrow, Icon, Pill, T } from "@/components/m3";
import { SegmentedControl, Toggle } from "@/components/native";
import { NotificationPermissionCard } from "@/components/PermissionCard";
import { dayKey } from "@/lib/db/seed";
import { clearSamples, newId, put, setSetting } from "@/lib/db/store";
import { success, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { keyboardScrollProps } from "@/lib/motion";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const STEPS = ["Bienvenue", "Ton profil", "Autorisations", "C'est parti"] as const;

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

function Choice({ title, text, selected, onPress }: { title: string; text: string; selected: boolean; onPress: () => void }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={() => {
        tick();
        onPress();
      }}
      className={cn("min-h-[84px] flex-row items-center gap-item rounded-card p-inset active:opacity-80", selected ? "bg-secondary" : "bg-card")}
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
  const [sex, setSex] = useState<"H" | "F">("H");
  const [sporty, setSporty] = useState(false);
  const [heightCm, setHeight] = useState<number | null>(null);
  const [weightKg, setWeight] = useState<number | null>(null);
  const [samples, setSamples] = useState(true);
  const last = step === STEPS.length - 1;

  const finish = async () => {
    if (!samples) await clearSamples();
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
          <View className="flex-row items-center gap-stack" accessibilityLabel={`Étape ${step + 1} sur ${STEPS.length}`}>
            {STEPS.map((name, i) => (
              <View key={name} className={cn("h-[6px] flex-1 rounded-full", i <= step ? "bg-primary" : "bg-muted")} />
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
              <Image source={require("../assets/icon.png")} style={{ width: 88, height: 88, borderRadius: 28 }} accessibilityLabel="Icône de Featness" />
              <T w="x" accessibilityRole="header" className="mt-inset text-[56px] leading-[64px] text-primary" style={{ letterSpacing: -1.5 }}>Featness</T>
              <T className="mt-stack text-[22px] leading-[28px]">Tes séances, tes charges et ton repos, sur ton téléphone et nulle part ailleurs.</T>
              <View className="mt-group gap-stack">
                <Point sf="dumbbell" md="fitness_center" title="Note chaque série" text="Poids, répétitions, tonnage et repos entre les séries." />
                <Point sf="chart.line.uptrend.xyaxis" md="trending_up" title="Sache quoi charger" text="Tes records et la charge suivante sont calculés pour toi." />
                <Point sf="lock" md="lock" title="100 % hors ligne" text="Aucun compte, aucun réseau : tout vit dans la base de ce téléphone." />
              </View>
            </View>
          ) : null}

          {step === 1 ? (
            <View>
              <Eyebrow className="text-primary">Étape 2 sur 4</Eyebrow>
              <T w="x" accessibilityRole="header" className="text-[34px] leading-[40px]" style={{ letterSpacing: -0.5 }}>Ton profil</T>
              <T className="mt-stack text-muted-foreground">Tu peux tout changer plus tard, et laisser vide ce que tu ne connais pas.</T>
              <View className="mt-group gap-item">
                <SegmentedControl options={[{ label: "Homme", value: "H" }, { label: "Femme", value: "F" }]} value={sex} onChange={setSex} />
                <View className="rounded-card bg-card px-inset py-stack">
                  <Toggle label="Je pratique un sport" detail="En plus de la musculation" value={sporty} onChange={setSporty} />
                </View>
                <View className="flex-row gap-stack">
                  <NumberField className="flex-1" integer label="Taille" unit="cm" value={heightCm} onCommit={setHeight} />
                  <NumberField className="flex-1" label="Poids" unit="kg" value={weightKg} onCommit={setWeight} />
                </View>
              </View>
            </View>
          ) : null}

          {step === 2 ? (
            <View>
              <Eyebrow className="text-primary">Étape 3 sur 4</Eyebrow>
              <T w="x" accessibilityRole="header" className="text-[34px] leading-[40px]" style={{ letterSpacing: -0.5 }}>Autorisations</T>
              <T className="mt-stack text-muted-foreground">Featness n'en demande qu'une. Tu peux la refuser : le minuteur reste visible dans l'application.</T>
              <View className="mt-group gap-stack">
                <NotificationPermissionCard />
                <Point sf="tray" md="inbox" title="Stockage" text="La base est rangée dans l'espace privé de l'application : aucune autorisation à donner." />
                <Point sf="square.and.arrow.up" md="share" title="Export" text="Tu choisis où envoyer ton fichier au moment du partage : aucune autorisation à donner." />
              </View>
            </View>
          ) : null}

          {step === 3 ? (
            <View>
              <Eyebrow className="text-primary">Étape 4 sur 4</Eyebrow>
              <T w="x" accessibilityRole="header" className="text-[34px] leading-[40px]" style={{ letterSpacing: -0.5 }}>C'est parti</T>
              <T className="mt-stack text-muted-foreground">Choisis comment tu veux découvrir l'application.</T>
              <View className="mt-group gap-stack" accessibilityRole="radiogroup">
                <Choice title="Avec des exemples" text="Cinq semaines de séances inventées pour voir chaque écran rempli. Effaçables d'un geste." selected={samples} onPress={() => setSamples(true)} />
                <Choice title="À vide" text="Seulement la liste d'exercices. Ta première séance sera la tienne." selected={!samples} onPress={() => setSamples(false)} />
              </View>
            </View>
          ) : null}
        </ScrollView>

        <View style={{ ...readable, paddingHorizontal: space.margin, paddingBottom: insets.bottom + space.inset, paddingTop: space.stack }} className="flex-row gap-stack">
          {step > 0 ? <Pill variant="tonal" size="lg" label="Retour" onPress={() => setStep(step - 1)} /> : null}
          <Pill
            className="flex-1"
            size="lg"
            label={last ? "Commencer" : "Continuer"}
            icon={last ? { sf: "checkmark", md: "check" } : { sf: "arrow.right", md: "arrow_forward" }}
            onPress={() => (last ? void finish() : setStep(step + 1))}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
