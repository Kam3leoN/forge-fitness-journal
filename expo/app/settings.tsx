import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { NumberField } from "@/components/forms";
import { IconBtn, Pill, SectionTitle, T } from "@/components/m3";
import { NotificationPermissionCard } from "@/components/PermissionCard";
import { SegmentedControl, Toggle } from "@/components/native";
import { useToast } from "@/components/ui/Toast";
import { clearSamples, exportable, getData, put, remove, replaceAll, restoreSnapshot, setSetting, takeSnapshot, useData } from "@/lib/db/store";
import { dayKey } from "@/lib/db/seed";
import type { Data } from "@/lib/db/types";
import { fullJSON, setsCSV } from "@/lib/exportBuild";
import { saveAndShare } from "@/lib/exportFile";
import { clock, dayLabel } from "@/lib/format";
import { keyboardScrollProps } from "@/lib/motion";
import { usePushedContent } from "@/lib/screen";

export default function SettingsScreen() {
  const data = useData();
  const content = usePushedContent();
  const toast = useToast();
  const [failed, setFailed] = useState("");
  const get = (id: string) => data.settings.find((s) => s.id === id)?.value;
  const snapshots = [...data.snapshots].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const isSample = get("sample") === "1";

  const backup = () => {
    const { ready: _r, storage: _s, saveFailed: _f, ...before } = getData();
    return before as Data;
  };

  const share = async (kind: "json" | "csv") => {
    setFailed("");
    const name = `featness-${dayKey(new Date())}.${kind}`;
    try {
      const result = await saveAndShare(name, kind === "json" ? fullJSON(exportable()) : setsCSV(getData()), kind === "json" ? "application/json" : "text/csv");
      if (result === "enregistre") toast.show({ message: `${name} enregistré` });
    } catch {
      setFailed(`Le fichier ${kind.toUpperCase()} n'a pas pu être créé. Réessaie.`);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView className="flex-1 bg-background" contentContainerStyle={content} contentInsetAdjustmentBehavior="automatic" {...keyboardScrollProps}>
        <T w="b" accessibilityRole="header" className="mb-item text-[22px] leading-[28px]">Profil</T>
        <View className="gap-stack">
          <SegmentedControl
            options={[{ label: "Homme", value: "H" }, { label: "Femme", value: "F" }]}
            value={get("sex") === "F" ? "F" : "H"}
            onChange={(v) => setSetting("sex", v)}
          />
          <View className="rounded-card bg-card px-inset py-stack">
            <Toggle label="Je pratique un sport" detail="En plus de la musculation" value={get("sporty") === "1"} onChange={(v) => setSetting("sporty", v ? "1" : "0")} />
          </View>
          <NumberField integer label="Taille" unit="cm" value={Number(get("heightCm")) || null} onCommit={(v) => setSetting("heightCm", v ? String(v) : "")} />
        </View>

        <SectionTitle>Autorisations</SectionTitle>
        <NotificationPermissionCard />

        <SectionTitle>Exporter</SectionTitle>
        <View className="flex-row gap-stack">
          <Pill className="flex-1" size="lg" label="JSON" icon={{ sf: "square.and.arrow.up", md: "share" }} onPress={() => void share("json")} />
          <Pill className="flex-1" size="lg" variant="tonal" label="CSV" icon={{ sf: "square.and.arrow.up", md: "share" }} onPress={() => void share("csv")} />
        </View>
        <T className="mt-stack text-[13px] leading-[18px] text-muted-foreground">Le JSON contient tout. Le CSV liste tes séries, une par ligne.</T>
        {failed ? <T className="mt-stack text-[15px] text-destructive">{failed}</T> : null}

        <SectionTitle action={<Pill variant="tonal" label="Créer" icon={{ sf: "plus", md: "add" }} onPress={() => { takeSnapshot(); toast.show({ message: "Instantané créé" }); }} />}>Instantanés</SectionTitle>
        {snapshots.length === 0 ? (
          <T className="text-muted-foreground">Un instantané garde une copie de tout sur ce téléphone, pour y revenir sans réseau.</T>
        ) : (
          <View className="gap-stack">
            {snapshots.map((snap) => {
              const at = new Date(snap.createdAt);
              return (
                <View key={snap.id} className="min-h-[64px] flex-row items-center gap-stack rounded-card bg-card py-stack pl-inset pr-stack">
                  <T w="m" className="flex-1">{`${dayLabel(at)} ${clock(at)}`}</T>
                  <Pill
                    variant="text"
                    label="Restaurer"
                    onPress={() => {
                      const before = backup();
                      void restoreSnapshot(snap.id);
                      toast.show({ message: "Instantané restauré", action: { label: "Annuler", onPress: () => void replaceAll(before) } });
                    }}
                  />
                  <IconBtn
                    sf="trash"
                    md="delete"
                    tone="plain"
                    label="Supprimer l'instantané"
                    onPress={() => {
                      remove("snapshots", snap.id);
                      toast.show({ message: "Instantané supprimé", action: { label: "Annuler", onPress: () => put("snapshots", snap) } });
                    }}
                  />
                </View>
              );
            })}
          </View>
        )}

        <SectionTitle>Stockage</SectionTitle>
        <T className="text-muted-foreground">
          {data.storage === "sqlite"
            ? `Tout est enregistré dans la base SQLite de ce téléphone : ${data.sessions.length} séances, ${data.sets.length} séries, ${data.body.length} relevés de mesures, ${data.sleep.length} nuits et ${data.recovery.length} notes de récupération. Rien ne sort sans ton export.`
            : "La base SQLite n'est disponible que dans l'application installée. Ici, les données restent dans cet appareil, dans un stockage provisoire."}
        </T>
        {isSample ? (
          <Pill
            className="mt-inset self-start"
            variant="danger"
            label="Effacer les données d'exemple"
            onPress={() => {
              const before = backup();
              void clearSamples();
              toast.show({ message: "Exemples effacés", action: { label: "Annuler", onPress: () => void replaceAll(before) } });
            }}
          />
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
