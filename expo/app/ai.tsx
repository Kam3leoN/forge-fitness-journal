import { router } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { Chip, Eyebrow, Field, Group, Pill, T } from "@/components/m3";
import { Toggle } from "@/components/native";
import { useToast } from "@/components/ui/Toast";
import { getAiKey, removeAiKey, saveAiKey, testProvider } from "@/lib/ai";
import { setSetting } from "@/lib/db/store";
import { isLocalHost, PROVIDER_DEFAULTS, type Provider, type ProviderKind } from "@/lib/engine/scan";
import { t } from "@/lib/i18n";
import { keyboardScrollProps } from "@/lib/motion";
import { usePrefs } from "@/lib/prefs";
import { usePushedContent } from "@/lib/screen";
import { secureAvailable } from "@/lib/secure";

const KINDS: ProviderKind[] = ["openai", "anthropic", "gemini", "compatible"];
const NAMES: Record<ProviderKind, string> = { openai: "OpenAI", anthropic: "Claude", gemini: "Gemini", compatible: "" };

/** Which AI provider reads training sheets, with the user's own key. */
export default function AiSettings() {
  const prefs = usePrefs();
  const content = usePushedContent();
  const toast = useToast();
  const provider = prefs.provider;
  const [hasKey, setHasKey] = useState(false);
  const [key, setKey] = useState("");
  const [test, setTest] = useState<"idle" | "busy" | "ok" | "fail">("idle");

  useEffect(() => {
    void getAiKey().then((k) => setHasKey(Boolean(k)));
  }, []);

  const save = (patch: Partial<Provider>) => {
    setTest("idle");
    setSetting("aiProvider", JSON.stringify({ ...provider, ...patch }));
  };

  const runTest = async () => {
    setTest("busy");
    setTest((await testProvider(provider)) ? "ok" : "fail");
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView className="flex-1 bg-background" contentContainerStyle={content} contentInsetAdjustmentBehavior="automatic" {...keyboardScrollProps}>
        <Group>
          <Toggle label={t("ai.enable")} detail={t("ai.enableDetail")} value={prefs.ai} onChange={(on) => setSetting("ai", on ? "1" : "0")} />
        </Group>
        <T className="mt-item text-[15px] leading-[20px] text-muted-foreground">{t("ai.onDevice")}</T>

        <Eyebrow className="mb-stack mt-group">{t("ai.provider")}</Eyebrow>
        <View className="flex-row flex-wrap gap-stack">
          {KINDS.map((kind) => (
            <Chip key={kind} label={NAMES[kind] || t("ai.other")} selected={provider.kind === kind} onPress={() => save({ kind, ...PROVIDER_DEFAULTS[kind] })} />
          ))}
        </View>

        <View className="mt-item gap-stack">
          <Field label={t("ai.url")} value={provider.baseUrl} onChangeText={(baseUrl) => save({ baseUrl })} autoCapitalize="none" autoCorrect={false} keyboardType="url" />
          <Field label={t("ai.model")} value={provider.model} onChangeText={(model) => save({ model })} autoCapitalize="none" autoCorrect={false} />
          <Field label={t("ai.key")} value={key} onChangeText={setKey} autoCapitalize="none" autoCorrect={false} secureTextEntry autoComplete="off" placeholder={hasKey ? "••••••••" : undefined} />
          <T className="text-[15px] leading-[20px] text-muted-foreground">{!secureAvailable ? t("ai.keyPreview") : hasKey ? t("ai.keySaved") : t("ai.keyNone")}</T>
          <View className="flex-row flex-wrap gap-stack">
            <Pill
              label={t("ai.saveKey")}
              disabled={!key.trim()}
              onPress={() => {
                void saveAiKey(key).then(() => {
                  setHasKey(true);
                  setKey("");
                  setTest("idle");
                  toast.show({ message: t("ai.keyStored") });
                });
              }}
            />
            {hasKey ? (
              <Pill
                variant="text"
                label={t("ai.removeKey")}
                onPress={() => {
                  void removeAiKey().then(() => {
                    setHasKey(false);
                    toast.show({ message: t("ai.keyRemoved") });
                  });
                }}
              />
            ) : null}
          </View>
        </View>

        <Pill className="mt-group" variant="tonal" disabled={test === "busy" || !provider.model.trim()} label={test === "busy" ? t("ai.testing") : t("ai.test")} onPress={() => void runTest()} />
        {test === "ok" ? <T accessibilityLiveRegion="polite" w="m" className="mt-stack text-primary">{t("ai.testOk")}</T> : null}
        {test === "fail" ? <T accessibilityLiveRegion="polite" className="mt-stack text-destructive">{t("ai.testFail")}</T> : null}

        <T className="mt-group text-[15px] leading-[20px] text-muted-foreground">{isLocalHost(provider.baseUrl) ? t("ai.local") : t("ai.privacy")}</T>
        {prefs.ai ? <Pill className="mt-inset" size="lg" label={t("ai.openScan")} icon={{ sf: "camera", md: "photo_camera" }} onPress={() => router.push("/scan")} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
