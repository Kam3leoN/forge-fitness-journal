import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { BirthFields, BirthTimeField, NumberField } from "@/components/forms";
import { Field, Group, IconBtn, NavRow, Pill, SectionTitle, SettingRow, T } from "@/components/m3";
import { SegmentedControl, Stepper, Toggle } from "@/components/native";
import { NotificationPermissionCard } from "@/components/PermissionCard";
import { LockSettings } from "@/components/settings/LockSettings";
import { PlatesEditor } from "@/components/settings/PlatesEditor";
import { useToast } from "@/components/ui/Toast";
import { dayKey } from "@/lib/db/seed";
import { clearSamples, exportable, getData, put, remove, replaceAll, restoreSnapshot, setLanguage, setSetting, takeSnapshot, useData } from "@/lib/db/store";
import type { Data } from "@/lib/db/types";
import { chosenModel } from "@/lib/engine/models";
import { fullJSON, setsCSV } from "@/lib/exportBuild";
import { saveAndShare } from "@/lib/exportFile";
import { clock, dayLabel } from "@/lib/format";
import { t, tn } from "@/lib/i18n";
import { keyboardScrollProps } from "@/lib/motion";
import { loadout, usePrefs } from "@/lib/prefs";
import { usePushedContent } from "@/lib/screen";

export default function SettingsScreen() {
  const data = useData();
  const prefs = usePrefs();
  const content = usePushedContent();
  const toast = useToast();
  const [failed, setFailed] = useState("");
  const get = (id: string) => data.settings.find((s) => s.id === id)?.value;
  const flag = (id: string) => (on: boolean) => setSetting(id, on ? "1" : "0");
  const snapshots = [...data.snapshots].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const isSample = get("sample") === "1";
  const unit = prefs.weightUnit;
  const { bar } = loadout(prefs);

  const backup = () => {
    const { ready: _r, storage: _s, saveFailed: _f, ...before } = getData();
    return before as Data;
  };

  const share = async (kind: "json" | "csv") => {
    setFailed("");
    const name = `featness-${dayKey(new Date())}.${kind}`;
    try {
      const result = await saveAndShare(name, kind === "json" ? fullJSON(exportable()) : setsCSV(getData()), kind === "json" ? "application/json" : "text/csv");
      if (result === "enregistre") toast.show({ message: t("export.saved", { name }) });
    } catch {
      setFailed(t("export.failed", { kind: kind.toUpperCase() }));
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView className="flex-1 bg-background" contentContainerStyle={content} contentInsetAdjustmentBehavior="automatic" {...keyboardScrollProps}>
        <T w="b" accessibilityRole="header" className="mb-item text-[22px] leading-[28px]">{t("settings.general")}</T>
        <Group>
          <SettingRow below label={t("settings.language")}>
            <SegmentedControl
              options={[{ label: t("common.auto"), value: "auto" }, { label: "English", value: "en" }, { label: "Français", value: "fr" }]}
              value={prefs.langPref}
              onChange={setLanguage}
            />
          </SettingRow>
          <SettingRow below label={t("settings.weightUnit")}>
            <SegmentedControl options={[{ label: "kg", value: "kg" }, { label: "lb", value: "lb" }]} value={prefs.weightUnit} onChange={(v) => setSetting("weightUnit", v)} />
          </SettingRow>
          <SettingRow below label={t("settings.distanceUnit")}>
            <SegmentedControl options={[{ label: "km", value: "km" }, { label: "mi", value: "mi" }]} value={prefs.distanceUnit} onChange={(v) => setSetting("distanceUnit", v)} />
          </SettingRow>
          <SettingRow below label={t("settings.weekStart")}>
            <SegmentedControl
              options={[{ label: t("common.auto"), value: "auto" }, { label: t("week.mon"), value: "mon" }, { label: t("week.sun"), value: "sun" }]}
              value={prefs.weekStart}
              onChange={(v) => setSetting("weekStart", v)}
            />
          </SettingRow>
          <Stepper label={t("settings.weeklyGoal")} value={prefs.weeklyGoal} min={1} max={14} onChange={(v) => setSetting("weeklyGoal", String(v))} format={(v) => tn("sessions", v)} />
          <Toggle label={t("settings.haptics")} detail={t("settings.hapticsDetail")} value={prefs.haptics} onChange={flag("haptics")} />
        </Group>
        <NavRow className="mt-stack" icon={{ sf: "paintpalette", md: "palette" }} label={t("nav.theme")} detail={t(`theme.mode.${prefs.themeMode}`)} onPress={() => router.push("/theme")} />

        <SectionTitle>{t("settings.workout")}</SectionTitle>
        <Group>
          <Toggle label={t("settings.restTimer")} detail={t("settings.restTimerDetail")} value={prefs.restTimer} onChange={flag("restTimer")} />
          <Stepper label={t("settings.restStep")} value={prefs.restStep} min={5} max={60} step={5} onChange={(v) => setSetting("restStep", String(v))} format={(v) => `± ${v} s`} />
          <Toggle label={t("settings.suggestions")} detail={t("settings.suggestionsDetail")} value={prefs.suggestions} onChange={flag("suggestions")} />
          <Toggle label={t("settings.rpe")} detail={t("settings.rpeDetail")} value={prefs.rpe} onChange={flag("rpe")} />
          <Toggle label={t("settings.keepAwake")} detail={t("settings.keepAwakeDetail")} value={prefs.keepAwake} onChange={flag("keepAwake")} />
          <Toggle label={t("settings.plateCalc")} detail={t("settings.plateCalcDetail")} value={prefs.plateCalc} onChange={flag("plateCalc")} />
        </Group>
        <PlatesEditor />
        <NumberField key={`bar-${unit}`} className="mt-item" label={t("settings.bar")} unit={unit} value={bar} onCommit={(v) => v !== null && setSetting(unit === "lb" ? "barLb" : "barKg", String(v))} />

        <SectionTitle>{t("nav.health")}</SectionTitle>
        <View className="gap-stack">
          <NavRow icon={{ sf: "heart", md: "favorite" }} label={t("health.row")} detail={t("health.rowDetail")} onPress={() => router.push("/health")} />
          <NavRow icon={{ sf: "figure", md: "accessibility_new" }} label={t("nav.bmi")} detail={t("bmi.rowDetail")} onPress={() => router.push("/bmi")} />
          <Group>
            <Toggle label={t("settings.heartToggle")} detail={t("settings.heartDetail")} value={prefs.heartRate} onChange={flag("heartRate")} />
          </Group>
          <NumberField integer label={t("settings.maxHr")} unit={t("heart.bpm")} value={prefs.maxHr} onCommit={(v) => v && setSetting("maxHr", String(v))} />
        </View>

        <SectionTitle>{t("settings.security")}</SectionTitle>
        <LockSettings />

        <SectionTitle>{t("settings.ai")}</SectionTitle>
        <NavRow
          icon={{ sf: "sparkles", md: "auto_awesome" }}
          label={t("settings.aiRow")}
          detail={prefs.ai ? t("settings.aiOn", { provider: chosenModel(prefs.aiModel, prefs.aiModelUrl)?.name ?? t("ai.other") }) : t("settings.aiOff")}
          onPress={() => router.push("/ai")}
        />

        <SectionTitle>{t("settings.profile")}</SectionTitle>
        <View className="gap-stack">
          <Field label={t("profile.name")} value={get("name") ?? ""} onChangeText={(v) => setSetting("name", v)} autoCapitalize="words" autoComplete="given-name" />
          <Field label={t("profile.lastName")} value={get("lastName") ?? ""} onChangeText={(v) => setSetting("lastName", v)} autoCapitalize="words" autoComplete="family-name" />
          <BirthFields value={prefs.birthDate} onChange={(v) => setSetting("birthDate", v)} />
          <BirthTimeField value={prefs.birthTime} onChange={(v) => setSetting("birthTime", v)} />
          <SegmentedControl
            options={[{ label: t("profile.man"), value: "H" }, { label: t("profile.woman"), value: "F" }]}
            value={get("sex") === "F" ? "F" : "H"}
            onChange={(v) => setSetting("sex", v)}
          />
          <Group>
            <Toggle label={t("profile.sporty")} detail={t("profile.sportyDetail")} value={get("sporty") === "1"} onChange={flag("sporty")} />
          </Group>
          <NumberField integer label={t("profile.height")} unit="cm" value={Number(get("heightCm")) || null} onCommit={(v) => setSetting("heightCm", v ? String(v) : "")} />
        </View>

        <SectionTitle>{t("settings.permissions")}</SectionTitle>
        <NotificationPermissionCard />

        <SectionTitle>{t("settings.tools")}</SectionTitle>
        <View className="gap-stack">
          <NavRow icon={{ sf: "calendar", md: "calendar_month" }} label={t("nav.programs")} detail={t("more.programs")} onPress={() => router.push("/programs")} />
          <NavRow icon={{ sf: "list.bullet.clipboard", md: "assignment" }} label={t("nav.routines")} detail={t("routines.rowDetail")} onPress={() => router.push("/routines")} />
          <NavRow icon={{ sf: "function", md: "calculate" }} label={t("nav.onerm")} detail={t("onerm.rowDetail")} onPress={() => router.push("/onerm")} />
        </View>

        <SectionTitle>{t("settings.export")}</SectionTitle>
        <View className="flex-row gap-stack">
          <Pill className="flex-1" size="lg" label="JSON" icon={{ sf: "square.and.arrow.up", md: "share" }} onPress={() => void share("json")} />
          <Pill className="flex-1" size="lg" variant="tonal" label="CSV" icon={{ sf: "square.and.arrow.up", md: "share" }} onPress={() => void share("csv")} />
        </View>
        <T className="mt-stack text-[13px] leading-[18px] text-muted-foreground">{t("export.hint")}</T>
        {failed ? <T className="mt-stack text-[15px] text-destructive">{failed}</T> : null}

        <SectionTitle action={<Pill variant="tonal" label={t("snapshot.create")} icon={{ sf: "plus", md: "add" }} onPress={() => { takeSnapshot(); toast.show({ message: t("snapshot.created") }); }} />}>{t("settings.snapshots")}</SectionTitle>
        {snapshots.length === 0 ? (
          <T className="text-muted-foreground">{t("snapshot.empty")}</T>
        ) : (
          <View className="gap-stack">
            {snapshots.map((snap) => {
              const at = new Date(snap.createdAt);
              return (
                <View key={snap.id} className="min-h-[64px] flex-row items-center gap-stack rounded-card bg-card py-stack pl-inset pr-stack">
                  <T w="m" className="flex-1">{`${dayLabel(at)} ${clock(at)}`}</T>
                  <Pill
                    variant="text"
                    label={t("snapshot.restore")}
                    onPress={() => {
                      const before = backup();
                      void restoreSnapshot(snap.id);
                      toast.show({ message: t("snapshot.restored"), action: { label: t("common.undo"), onPress: () => void replaceAll(before) } });
                    }}
                  />
                  <IconBtn
                    sf="trash"
                    md="delete"
                    tone="plain"
                    label={t("snapshot.delete")}
                    onPress={() => {
                      remove("snapshots", snap.id);
                      toast.show({ message: t("snapshot.deleted"), action: { label: t("common.undo"), onPress: () => put("snapshots", snap) } });
                    }}
                  />
                </View>
              );
            })}
          </View>
        )}

        <SectionTitle>{t("settings.storage")}</SectionTitle>
        <T className="text-muted-foreground">
          {data.storage === "sqlite"
            ? t("storage.sqlite", { sessions: data.sessions.length, sets: data.sets.length, body: data.body.length, nights: data.sleep.length, notes: data.recovery.length })
            : t("storage.preview")}
        </T>
        {isSample ? (
          <Pill
            className="mt-inset self-start"
            variant="danger"
            label={t("settings.clearSamples")}
            onPress={() => {
              const before = backup();
              void clearSamples();
              toast.show({ message: t("home.samplesCleared"), action: { label: t("common.undo"), onPress: () => void replaceAll(before) } });
            }}
          />
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
