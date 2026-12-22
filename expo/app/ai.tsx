import { router } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";

import { Eyebrow, Field, Group, Icon, Panel, Pill, SectionTitle, T } from "@/components/m3";
import { Toggle } from "@/components/native";
import { useToast } from "@/components/ui/Toast";
import { forgetOnlineKey, testModel } from "@/lib/ai";
import { setSetting } from "@/lib/db/store";
import { chosenModel, CUSTOM_MODEL, gigabytes, isModelUrl, type LocalModel, MODELS } from "@/lib/engine/models";
import { tick } from "@/lib/haptics";
import { t } from "@/lib/i18n";
import { deleteModel, deviceRamGb, downloadModel, isDownloaded, llmAvailable, modelFits } from "@/lib/llm";
import { keyboardScrollProps } from "@/lib/motion";
import { usePrefs } from "@/lib/prefs";
import { usePushedContent } from "@/lib/screen";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

function ModelChoice({ title, detail, selected, warn, onPress }: { title: string; detail: string; selected: boolean; warn?: string; onPress: () => void }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="radio"
      aria-checked={selected}
      onPress={() => {
        tick();
        onPress();
      }}
      className={cn("min-h-[72px] flex-row items-center gap-item rounded-card p-inset active:opacity-80", selected ? "bg-secondary" : "bg-card")}
    >
      <View className="flex-1">
        <T w="b" className={selected ? "text-secondary-foreground" : "text-foreground"}>{title}</T>
        <T className={cn("text-[15px] leading-[20px]", selected ? "text-secondary-foreground" : "text-muted-foreground")}>{detail}</T>
        {warn ? <T w="m" className="text-[13px] leading-[18px] text-destructive">{warn}</T> : null}
      </View>
      {selected ? <Icon sf="checkmark.circle" md="check_circle" size={26} color={c.secondaryForeground} /> : null}
    </Pressable>
  );
}

/** The model that reads training sheets on the phone itself: which one, its download, and a test. */
export default function AiSettings() {
  const prefs = usePrefs();
  const content = usePushedContent();
  const toast = useToast();
  const model = chosenModel(prefs.aiModel, prefs.aiModelUrl);
  const [url, setUrl] = useState(prefs.aiModelUrl);
  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [test, setTest] = useState<"idle" | "busy" | "ok" | "fail">("idle");
  const ram = deviceRamGb();

  useEffect(() => {
    void forgetOnlineKey();
  }, []);
  useEffect(() => {
    setReady(model ? isDownloaded(model) : false);
    setTest("idle");
    setFailed(false);
  }, [model?.url]);

  const choose = (id: string) => setSetting("aiModel", id);

  const fetchModel = async (target: LocalModel) => {
    setFailed(false);
    setProgress(0);
    try {
      await downloadModel(target, setProgress);
      setReady(true);
      toast.show({ message: t("ai.downloaded", { name: target.name }) });
    } catch {
      setFailed(true);
    }
    setProgress(null);
  };

  const runTest = async () => {
    if (!model) return;
    setTest("busy");
    setTest((await testModel(model)) ? "ok" : "fail");
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView className="flex-1 bg-background" contentContainerStyle={content} contentInsetAdjustmentBehavior="automatic" {...keyboardScrollProps}>
        <Group>
          <Toggle label={t("ai.enable")} detail={t("ai.enableDetail")} value={prefs.ai} onChange={(on) => setSetting("ai", on ? "1" : "0")} />
        </Group>
        <T className="mt-item text-[15px] leading-[20px] text-muted-foreground">{t("ai.onDevice")}</T>
        {llmAvailable ? null : (
          <Panel className="mt-item" tone="tonal">
            <T w="b" className="text-secondary-foreground">{t("ai.engineMissing")}</T>
            <T className="mt-inline text-[15px] leading-[20px] text-secondary-foreground">{t("ai.engineMissingText")}</T>
          </Panel>
        )}

        <SectionTitle>{t("ai.model")}</SectionTitle>
        <View className="gap-stack" accessibilityRole="radiogroup">
          {MODELS.map((m) => (
            <ModelChoice
              key={m.id}
              title={m.name}
              detail={t("ai.modelDetail", { size: gigabytes(m.sizeBytes), ram: m.ramGb })}
              warn={llmAvailable && !modelFits(m) ? t("ai.tooBig", { ram }) : undefined}
              selected={prefs.aiModel === m.id}
              onPress={() => choose(m.id)}
            />
          ))}
          <ModelChoice title={t("ai.custom")} detail={t("ai.customDetail")} selected={prefs.aiModel === CUSTOM_MODEL} onPress={() => choose(CUSTOM_MODEL)} />
        </View>
        {prefs.aiModel === CUSTOM_MODEL ? (
          <View className="mt-item">
            <Field
              label={t("ai.url")}
              value={url}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              placeholder="https://…/model.litertlm"
              onChangeText={(text) => {
                setUrl(text);
                setSetting("aiModelUrl", text.trim());
              }}
            />
            {url.trim() && !isModelUrl(url) ? <T className="mt-stack text-[15px] leading-[20px] text-destructive">{t("ai.urlBad")}</T> : null}
          </View>
        ) : null}

        <SectionTitle>{t("ai.file")}</SectionTitle>
        <Panel>
          <Eyebrow className={ready ? "text-primary" : undefined}>{model?.name ?? t("ai.custom")}</Eyebrow>
          <T w="b" className="text-[22px] leading-[28px]">
            {!model ? t("ai.noModel") : progress !== null ? t("ai.downloading", { percent: Math.round(progress * 100) }) : ready ? t("ai.ready") : t("ai.notDownloaded")}
          </T>
          {progress !== null ? (
            <View className="mt-item h-[8px] overflow-hidden rounded-full bg-muted" accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}>
              <View className="h-[8px] rounded-full bg-primary" style={{ width: `${Math.max(2, progress * 100)}%` }} />
            </View>
          ) : null}
          <T className="mt-stack text-[15px] leading-[20px] text-muted-foreground">{ready ? t("ai.readyText") : t("ai.downloadText")}</T>
          {failed ? <T accessibilityLiveRegion="polite" className="mt-stack text-[15px] leading-[20px] text-destructive">{t("ai.downloadFailed")}</T> : null}
          {model && progress === null ? (
            <View className="mt-inset flex-row flex-wrap gap-stack">
              {ready ? (
                <>
                  <Pill variant="tonal" disabled={test === "busy"} label={test === "busy" ? t("ai.testing") : t("ai.test")} onPress={() => void runTest()} />
                  <Pill
                    variant="text"
                    label={t("ai.delete")}
                    onPress={() => {
                      deleteModel(model);
                      setReady(false);
                      toast.show({ message: t("ai.deleted", { name: model.name }) });
                    }}
                  />
                </>
              ) : (
                <Pill disabled={!llmAvailable} label={failed ? t("common.retry") : t("ai.download")} icon={{ sf: "square.and.arrow.down", md: "download" }} onPress={() => void fetchModel(model)} />
              )}
            </View>
          ) : null}
          {test === "ok" ? <T accessibilityLiveRegion="polite" w="m" className="mt-stack text-primary">{t("ai.testOk")}</T> : null}
          {test === "fail" ? <T accessibilityLiveRegion="polite" className="mt-stack text-destructive">{t("ai.testFail")}</T> : null}
        </Panel>

        <T className="mt-group text-[15px] leading-[20px] text-muted-foreground">{t("ai.privacy")}</T>
        {prefs.ai ? <Pill className="mt-inset" size="lg" label={t("ai.openScan")} icon={{ sf: "camera", md: "photo_camera" }} onPress={() => router.push("/scan")} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
