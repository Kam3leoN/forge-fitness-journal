import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { FlatList, View } from "react-native";

import { Eyebrow, IconBtn, Panel, Pill, T } from "@/components/m3";
import { useToast } from "@/components/ui/Toast";
import { scanSheet } from "@/lib/ai";
import { getData, newId, put, setSetting } from "@/lib/db/store";
import type { Exercise } from "@/lib/db/types";
import { chosenModel } from "@/lib/engine/models";
import { matchExercise, type ScanItem } from "@/lib/engine/scan";
import { isDownloaded } from "@/lib/llm";
import { mmss } from "@/lib/format";
import { success } from "@/lib/haptics";
import { t, tn } from "@/lib/i18n";
import { type Picked, pickerAvailable, pickPhoto } from "@/lib/picker";
import { usePrefs } from "@/lib/prefs";
import { usePushedContent } from "@/lib/screen";

type Stage = "pick" | "reading" | "failed" | "review";

/** A photo of a training sheet, read by the model on the phone, checked by the user, then added. */
export default function ScanScreen() {
  const prefs = usePrefs();
  const content = usePushedContent();
  const toast = useToast();
  const [stage, setStage] = useState<Stage>("pick");
  const [photo, setPhoto] = useState<Picked | null>(null);
  const [items, setItems] = useState<ScanItem[]>([]);
  const [notice, setNotice] = useState("");
  const model = chosenModel(prefs.aiModel, prefs.aiModelUrl);
  const usable = prefs.ai && model !== null && isDownloaded(model);

  const read = async (picked: Picked) => {
    setStage("reading");
    try {
      if (!model) throw new Error("no model");
      const found = await scanSheet(model, picked.uri);
      setItems(found);
      setStage("review");
    } catch {
      setStage("failed");
    }
  };

  const pick = async (source: "camera" | "library") => {
    setNotice("");
    const picked = await pickPhoto(source);
    if (picked === "denied") return setNotice(t("scan.denied"));
    if (!picked) return;
    setPhoto(picked);
    // The model runs on this phone: the photo goes nowhere, so nothing to confirm.
    void read(picked);
  };

  /** Adds what is new to the exercise list and returns the ids of every scanned exercise, in the sheet's order. */
  const addAll = (): string[] => {
    const ids: string[] = [];
    let added = 0;
    for (const item of items) {
      const known = matchExercise(item.name, getData().exercises);
      if (known) {
        ids.push(known);
        continue;
      }
      const created: Exercise = {
        id: newId("ex"), name: item.name, kind: "machine", muscle: "", repMin: item.repMin || 8, repMax: item.repMax || Math.max(12, item.repMin), incrementKg: 2.5,
        restSec: item.restSec, seat: "", backrest: "", grip: "", range: "", machineNotes: "", pain: 0, mobility: 3, bodyNotes: "",
      };
      put("exercises", created);
      ids.push(created.id);
      added += 1;
    }
    success();
    toast.show({ message: tn("scanAdded", added) });
    return [...new Set(ids)];
  };

  /** Keeps the sheet as a routine, with its sets, reps and rests. */
  const saveRoutine = () => {
    const ids = addAll();
    const routineId = newId("rt");
    put("routines", { id: routineId, name: t("routines.scanned"), note: "", createdAt: new Date().toISOString() });
    ids.forEach((exerciseId, position) => {
      const item = items.find((i) => matchExercise(i.name, getData().exercises) === exerciseId);
      put("routineItems", { id: newId("ri"), routineId, exerciseId, position, sets: item?.sets || 3, repMin: item?.repMin || 8, repMax: item?.repMax || 12, restSec: item?.restSec ?? 0 });
    });
    router.replace(`/routine/${routineId}`);
  };

  const start = () => {
    const ids = addAll();
    const open = getData().sessions.find((s) => !s.endedAt);
    const id = open?.id ?? newId("s");
    if (!open) put("sessions", { id, startedAt: new Date().toISOString(), endedAt: null, note: "" });
    const draft = (getData().settings.find((s) => s.id === `draft:${id}`)?.value ?? "").split(",").filter(Boolean);
    setSetting(`draft:${id}`, [...new Set([...draft, ...ids])].join(","));
    router.replace(`/session/${id}`);
  };

  if (!usable) {
    return (
      <View className="flex-1 bg-background" style={content}>
        <Panel>
          <T className="text-muted-foreground">{t("scan.off")}</T>
          <Pill className="mt-inset" label={t("scan.openAi")} onPress={() => router.replace("/ai")} />
        </Panel>
      </View>
    );
  }

  const preview = photo ? <Image source={{ uri: photo.uri }} contentFit="cover" accessibilityLabel={t("scan.photo")} style={{ width: "100%", height: 220, borderRadius: 28 }} /> : null;

  const header = (
    <View>
      {stage === "pick" ? (
        <View>
          <T className="text-muted-foreground">{t("scan.intro")}</T>
          {pickerAvailable ? (
            <View className="mt-inset gap-stack">
              <Pill size="lg" label={t("scan.camera")} icon={{ sf: "camera", md: "photo_camera" }} onPress={() => void pick("camera")} />
              <Pill size="lg" variant="tonal" label={t("scan.library")} icon={{ sf: "photo.on.rectangle", md: "photo_library" }} onPress={() => void pick("library")} />
            </View>
          ) : (
            <T w="m" className="mt-inset">{t("scan.unavailable")}</T>
          )}
          {notice ? <T accessibilityLiveRegion="polite" className="mt-item text-destructive">{notice}</T> : null}
        </View>
      ) : null}

      {stage === "reading" ? (
        <View accessibilityLabel={t("scan.reading")}>
          {preview}
          <T w="m" className="mb-item mt-inset text-muted-foreground">{t("scan.reading")}</T>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} className="mb-stack h-[72px] rounded-card bg-muted" />
          ))}
        </View>
      ) : null}

      {stage === "failed" && photo ? (
        <Panel>
          <T>{t("scan.failed")}</T>
          <Pill className="mt-inset" label={t("common.retry")} onPress={() => void read(photo)} />
          <Pill className="mt-stack" variant="text" label={t("scan.other")} onPress={() => setStage("pick")} />
        </Panel>
      ) : null}

      {stage === "review" ? (
        <View className="mb-item">
          <Eyebrow className="text-primary">{model?.name ?? ""}</Eyebrow>
          <T w="x" accessibilityRole="header" className="text-[28px] leading-[34px]" style={{ letterSpacing: -0.5 }}>{items.length ? tn("scanFound", items.length) : t("scan.empty")}</T>
          {items.length === 0 ? <Pill className="mt-inset" label={t("scan.other")} onPress={() => setStage("pick")} /> : null}
        </View>
      ) : null}
    </View>
  );

  return (
    <FlatList
      className="flex-1 bg-background"
      data={stage === "review" ? items : []}
      keyExtractor={(item, i) => `${i}-${item.name}`}
      contentContainerStyle={content}
      contentInsetAdjustmentBehavior="automatic"
      ItemSeparatorComponent={() => <View className="h-stack" />}
      ListHeaderComponent={header}
      ListFooterComponent={
        stage === "review" && items.length > 0 ? (
          <View className="mt-group gap-stack">
            <Pill size="lg" label={t("scan.start")} icon={{ sf: "play", md: "play_arrow" }} onPress={start} />
            <Pill variant="tonal" label={t("scan.saveRoutine")} icon={{ sf: "list.bullet.clipboard", md: "assignment" }} onPress={saveRoutine} />
            <Pill
              variant="text"
              label={t("scan.addOnly")}
              onPress={() => {
                addAll();
                router.back();
              }}
            />
          </View>
        ) : undefined
      }
      renderItem={({ item, index }) => {
        const known = matchExercise(item.name, getData().exercises);
        const reps = item.repMin ? (item.repMax > item.repMin ? `${item.repMin}–${item.repMax}` : String(item.repMin)) : "–";
        return (
          <View className="min-h-[72px] flex-row items-center gap-item rounded-card bg-card py-stack pl-inset pr-stack">
            <View className="flex-1">
              <Eyebrow className={known ? undefined : "text-primary"}>{known ? t("scan.known") : t("scan.new")}</Eyebrow>
              <T w="b">{item.name}</T>
              <T className="text-[15px] leading-[20px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                {[t("scan.detail", { sets: item.sets || "–", reps }), item.restSec ? t("scan.rest", { rest: mmss(item.restSec) }) : ""].filter(Boolean).join(" · ")}
              </T>
            </View>
            <IconBtn sf="xmark" md="close" tone="plain" label={t("scan.removeA11y", { name: item.name })} onPress={() => setItems(items.filter((_, i) => i !== index))} />
          </View>
        );
      }}
    />
  );
}
