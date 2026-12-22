import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { bareInput, Chip, Eyebrow, Field, Figure, font, Icon, IconBtn, Panel, Pill, T } from "@/components/m3";
import { Countdown, LiveTime, useNow } from "@/components/native";
import { useToast, useToastClearance } from "@/components/ui/Toast";
import { dayKey } from "@/lib/db/seed";
import { deleteSession, newId, put, remove, setSetting, useData } from "@/lib/db/store";
import type { Exercise, Session, SetRow } from "@/lib/db/types";
import { blankExercise, catalog } from "@/lib/engine/catalog";
import { heartSummary } from "@/lib/engine/heart";
import { nextOverload, type OverloadTarget } from "@/lib/engine/overload";
import { platesPerSide } from "@/lib/engine/plates";
import { setTonnage, tonnage } from "@/lib/engine/pr";
import { adaptiveRest } from "@/lib/engine/rest";
import { counted, kindOf, SET_KINDS, type SetKind, setTiming, warmupSets } from "@/lib/engine/sets";
import { stepFor } from "@/lib/engine/units";
import { clock, dayLabel, minutesLabel, mmss, num, parseNum, typedKg, weight, wNum, wUnit, numFine } from "@/lib/format";
import { success, tick } from "@/lib/haptics";
import { readHeart } from "@/lib/health";
import { t } from "@/lib/i18n";
import { useScreenOn } from "@/lib/keepAwake";
import { loadout, usePrefs } from "@/lib/prefs";
import { shiftRest, startRest, stopRest, useRestTimer } from "@/lib/restTimer";
import { usePushedContent } from "@/lib/screen";
import { locale } from "@/lib/locale";
import { exercisesByUse, lastPerformance, overloadFor, sessionOrder, sessionRecords, sessionStats } from "@/lib/stats";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const reasonText = (target: OverloadTarget) => (target.reason === "debut" ? "" : t(`reason.${target.reason}`));
/** A load and its repetitions; a set without load reads "Bodyweight × 12". */
const loadText = (set: { weightKg: number; reps: number }) => `${set.weightKg > 0 ? weight(set.weightKg) : t("session.bodyweight")} × ${set.reps}`;
const targetText = loadText;
const restText = mmss;
const machineLine = (e: Exercise) => [e.seat && t("session.seat", { v: e.seat }), e.backrest && t("session.backrest", { v: e.backrest }), e.grip, e.range].filter(Boolean).join(" · ");

/** Reads the session's heart rate from Health Connect and keeps its summary on the session. False when nothing was found. */
async function saveHeart(session: Session, endedAt: string, maxHr: number): Promise<boolean> {
  try {
    const summary = heartSummary(await readHeart(session.startedAt, endedAt), maxHr);
    if (!summary) return false;
    put("sessions", { ...session, endedAt, avgHr: summary.avg, maxHr: summary.max, hrZones: JSON.stringify(summary.zoneSec) });
    return true;
  } catch {
    return false;
  }
}

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const now = useNow("minute");
  const session = data.sessions.find((s) => s.id === id);
  if (!session) {
    return (
      <View className="flex-1 items-center justify-center gap-item bg-background p-margin">
        <T className="text-center text-muted-foreground">{t("session.gone")}</T>
        <Pill label={t("session.backHome")} onPress={() => router.replace("/")} />
      </View>
    );
  }
  const start = new Date(session.startedAt);
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={{ title: `${dayLabel(start, now)} · ${clock(start)}` }} />
      {session.endedAt ? <Summary session={session} /> : <Live session={session} />}
    </KeyboardAvoidingView>
  );
}

function useRemoveSession(session: Session, sets: SetRow[]) {
  const toast = useToast();
  return () => {
    stopRest();
    deleteSession(session);
    router.back();
    toast.show({
      message: t("session.deleted"),
      action: {
        label: t("common.undo"),
        onPress: () => {
          put("sessions", session);
          for (const row of sets) put("sets", row);
        },
      },
    });
  };
}

function StatStrip({ session, live }: { session: Session; live: boolean }) {
  const data = useData();
  const now = useNow("minute");
  const stats = sessionStats(data, session, now);
  if (live) {
    // Pendant la séance, les chiffres tiennent sur une ligne : la place est pour les séries.
    return (
      <View className="flex-row items-end gap-inset rounded-card bg-card px-inset py-item">
        <Figure className="flex-1" value={wNum(stats.tonnageKg)} unit={wUnit()} label={t("session.tonnage")} size={22} />
        <View>
          <LiveTime date={new Date(session.startedAt)} format="timer" size={22} weight="heavy" />
          <T className="text-[13px] leading-[18px] text-muted-foreground">{t("session.duration")}</T>
        </View>
        <Figure value={stats.avgRestSec ? restText(stats.avgRestSec) : "–"} label={t("session.avgRest")} size={22} />
      </View>
    );
  }
  return (
    <Panel>
      <Eyebrow>{t("session.totalTonnage")}</Eyebrow>
      <View className="flex-row items-baseline gap-inline">
        <T w="x" className="text-[44px] leading-[52px]" style={{ letterSpacing: -1, fontVariant: ["tabular-nums"] }}>{wNum(stats.tonnageKg)}</T>
        <T w="sb" className="text-muted-foreground">{wUnit()}</T>
      </View>
      <View className="mt-stack flex-row gap-inset">
        <View className="flex-1">
          <Figure value={num(Math.round(stats.minutes))} unit="min" size={22} />
          <T className="text-[13px] leading-[18px] text-muted-foreground">{t("session.duration")}</T>
        </View>
        <Figure className="flex-1" value={wNum(stats.density)} unit={`${wUnit()}/min`} label={t("session.density")} size={22} />
        <Figure className="flex-1" value={stats.avgRestSec ? restText(stats.avgRestSec) : "–"} label={t("session.avgRest")} size={22} />
      </View>
      {stats.avgWorkSec ? <T className="mt-stack text-[15px] leading-[20px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>{t("session.avgWork", { time: restText(stats.avgWorkSec) })}</T> : null}
    </Panel>
  );
}

/** Une série notée : son numéro, sa charge, son tonnage. */
function SetLine({ index, row, onDelete }: { index: number; row: SetRow; onDelete?: () => void }) {
  const c = useThemeColors();
  const kind = kindOf(row);
  const detail = [kind !== "work" && t(`set.${kind}`), row.workSec ? t("session.workTime", { time: mmss(row.workSec) }) : "", row.rpe ? `RPE ${num(row.rpe)}` : ""].filter(Boolean).join(" · ");
  return (
    <View className="mb-stack min-h-[64px] flex-row items-center gap-item rounded-[22px] bg-secondary py-stack pl-item pr-stack">
      <View className="h-[40px] w-[40px] items-center justify-center rounded-full bg-secondary-foreground/10">
        <T w="b" className="text-secondary-foreground">{String(index + 1)}</T>
      </View>
      <View className="flex-1">
        <T w="b" className="text-[20px] leading-[26px] text-secondary-foreground" style={{ fontVariant: ["tabular-nums"] }}>{loadText(row)}</T>
        {detail ? <T className="text-[13px] leading-[18px] text-secondary-foreground" style={{ fontVariant: ["tabular-nums"] }}>{detail}</T> : null}
      </View>
      {row.weightKg > 0 ? <T w="m" className="text-[15px] leading-[20px] text-secondary-foreground" style={{ fontVariant: ["tabular-nums"] }}>{weight(setTonnage(row))}</T> : null}
      {onDelete ? (
        <Pressable accessibilityRole="button" accessibilityLabel={t("session.deleteSet", { n: index + 1 })} onPress={onDelete} className="h-[48px] w-[48px] items-center justify-center rounded-full active:bg-secondary-foreground/10">
          <Icon sf="xmark" md="close" size={20} color={c.secondaryForeground} />
        </Pressable>
      ) : (
        <View className="w-stack" />
      )}
    </View>
  );
}

function Stepper({ label, unit, value, onChange, onStep, keyboard }: { label: string; unit?: string; value: string; onChange: (v: string) => void; onStep: (dir: 1 | -1) => void; keyboard: "decimal-pad" | "number-pad" }) {
  const c = useThemeColors();
  const button = (dir: 1 | -1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(dir > 0 ? "session.more" : "session.less", { label })}
      onPress={() => {
        tick();
        onStep(dir);
      }}
      className="h-[52px] w-[48px] items-center justify-center rounded-[18px] bg-secondary active:opacity-70"
    >
      {dir > 0 ? <Icon sf="plus" md="add" size={22} color={c.secondaryForeground} /> : <Icon sf="minus" md="remove" size={22} color={c.secondaryForeground} />}
    </Pressable>
  );
  return (
    <View className="flex-1">
      <Eyebrow className="mb-inline text-center">{unit ? `${label} (${unit})` : label}</Eyebrow>
      <View className="flex-row items-center gap-inline">
        {button(-1)}
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChange}
          keyboardType={keyboard}
          selectTextOnFocus
          placeholder="–"
          placeholderTextColor={c.mutedForeground}
          className="min-h-[52px] min-w-0 flex-1 rounded-[18px] bg-input p-0 text-center text-[22px] text-foreground"
          style={[{ fontFamily: font.x, fontVariant: ["tabular-nums"] }, bareInput]}
        />
        {button(1)}
      </View>
    </View>
  );
}

function NavButton({ eyebrow, name, side, onPress, icon }: { eyebrow: string; name: string; side: "left" | "right"; onPress: () => void; icon: "back" | "next" | "add" }) {
  const c = useThemeColors();
  const glyph = icon === "back" ? <Icon sf="chevron.left" md="chevron_left" size={20} color={c.foreground} /> : icon === "next" ? <Icon sf="chevron.right" md="chevron_right" size={20} color={c.foreground} /> : <Icon sf="plus" md="add" size={20} color={c.foreground} />;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${eyebrow} : ${name}`}
      onPress={() => {
        tick();
        onPress();
      }}
      className="min-h-[56px] flex-1 flex-row items-center gap-stack rounded-[22px] bg-muted px-item active:opacity-70"
    >
      {side === "left" ? glyph : null}
      <View className={cn("flex-1", side === "right" && "items-end")}>
        <Eyebrow className="text-[11px] leading-[14px]">{eyebrow}</Eyebrow>
        <T w="b" numberOfLines={1} className="text-[15px] leading-[20px]">{name}</T>
      </View>
      {side === "right" ? glyph : null}
    </Pressable>
  );
}

function Live({ session }: { session: Session }) {
  const data = useData();
  const now = useNow("minute");
  const content = usePushedContent();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const c = useThemeColors();
  const rest = useRestTimer();
  const prefs = usePrefs();
  useScreenOn(prefs.keepAwake);
  const unit = prefs.weightUnit;
  const stats = sessionStats(data, session, now);
  const removeSession = useRemoveSession(session, stats.sets);

  const draftKey = `draft:${session.id}`;
  const added = (data.settings.find((s) => s.id === draftKey)?.value ?? "").split(",").filter(Boolean);
  const order = sessionOrder(stats.sets, added);
  // La page après le dernier exercice sert à en ajouter un.
  const [index, setIndex] = useState(() => {
    const lastId = stats.sets[stats.sets.length - 1]?.exerciseId;
    return lastId ? Math.max(0, order.indexOf(lastId)) : 0;
  });
  const position = Math.min(index, order.length);
  const exercise = data.exercises.find((e) => e.id === order[position]);
  const nameAt = (i: number) => data.exercises.find((e) => e.id === order[i])?.name ?? t("common.exercise");

  const [inputs, setInputs] = useState<Record<string, { w: string; r: string }>>({});
  const [query, setQuery] = useState("");
  const [rpe, setRpe] = useState<number | null>(null);
  const [kind, setKind] = useState<SetKind>("work");
  const [panelHeight, setPanelHeight] = useState(0);
  useToastClearance(Math.max(0, panelHeight - insets.bottom));

  const sets = exercise ? stats.sets.filter((s) => s.exerciseId === exercise.id) : [];
  const target = exercise ? overloadFor(data, exercise, session.id) : null;
  const lastSet = sets[sets.length - 1];
  const fallback = lastSet ? { w: wNum(lastSet.weightKg), r: String(lastSet.reps) } : target ? { w: wNum(target.weightKg), r: String(target.reps) } : { w: "", r: "" };
  const input = (exercise && inputs[exercise.id]) || fallback;
  const setInput = (patch: Partial<{ w: string; r: string }>) => exercise && setInputs((old) => ({ ...old, [exercise.id]: { ...input, ...patch } }));
  const w = parseNum(input.w);
  const r = parseNum(input.r);
  const noLoad = exercise?.kind === "corps";
  const valid = (noLoad ? (w ?? 0) >= 0 : w !== null && w > 0) && r !== null && r > 0 && Number.isInteger(r);
  // The set being done: which exercise and since when, kept so that it survives leaving the screen.
  const workKey = `work:${session.id}`;
  const [workFor, workAt] = (data.settings.find((s) => s.id === workKey)?.value ?? "").split("|");
  const startedAt = exercise && workFor === exercise.id && workAt ? new Date(workAt) : null;
  const previous = exercise ? lastPerformance(data, exercise.id, session.id) : [];
  const lastNight = data.sleep.find((s) => s.date === dayKey(new Date(session.startedAt)));

  const addExercise = (exerciseId: string) => {
    // A built-in exercise joins the journal the first time it is picked.
    const builtIn = data.exercises.some((e) => e.id === exerciseId) ? null : catalog(locale.lang).find((e) => e.id === exerciseId);
    if (builtIn) put("exercises", builtIn);
    const at = order.indexOf(exerciseId);
    if (at < 0) setSetting(draftKey, [...added, exerciseId].join(","));
    setIndex(at < 0 ? order.length : at);
    setQuery("");
  };

  const createExercise = () => {
    const name = query.trim();
    if (!name) return;
    const created = blankExercise(newId("ex"), name);
    put("exercises", created);
    addExercise(created.id);
  };

  const logSet = () => {
    if (!exercise || !valid) return;
    const at = new Date();
    const before = stats.sets[stats.sets.length - 1];
    const timing = setTiming(startedAt, at, before ? new Date(before.doneAt) : null);
    put("sets", {
      id: newId("set"), sessionId: session.id, exerciseId: exercise.id, reps: r, weightKg: typedKg(w ?? 0), doneAt: at.toISOString(), rpe: prefs.rpe ? rpe : null,
      restSec: timing.restSec, workSec: timing.workSec, kind: kind === "work" ? "" : kind,
    });
    if (startedAt) remove("settings", workKey);
    success();
    setRpe(null);
    setKind("work");
    if (!prefs.restTimer) return;
    startRest(
      adaptiveRest({
        reps: r,
        setNumber: sets.length + 1,
        baseSec: exercise.restSec,
        sleepHours: lastNight ? lastNight.totalMin / 60 : undefined,
        missedTarget: r < (target?.reps ?? exercise.repMin),
      }),
      exercise.id,
    );
  };

  const startSet = () => {
    if (!exercise) return;
    stopRest();
    setSetting(workKey, `${exercise.id}|${new Date().toISOString()}`);
  };

  const deleteSet = (row: SetRow) => {
    remove("sets", row.id);
    toast.show({ message: t("session.setDeleted"), action: { label: t("common.undo"), onPress: () => put("sets", row) } });
  };

  const finish = () => {
    stopRest();
    remove("settings", draftKey);
    remove("settings", workKey);
    const endedAt = new Date().toISOString();
    put("sessions", { ...session, endedAt });
    success();
    if (prefs.heartRate) void saveHeart(session, endedAt, prefs.maxHr);
  };

  const step = (field: "w" | "r", dir: 1 | -1) => {
    if (!exercise) return;
    if (field === "w") setInput({ w: num(Math.max(0, Math.round(((w ?? 0) + dir * stepFor(exercise.incrementKg, unit)) * 100) / 100)) });
    else setInput({ r: String(Math.max(1, Math.round(r ?? 0) + dir)) });
  };

  const load = loadout(prefs);
  const plateLoad = prefs.plateCalc && exercise?.kind === "libre" && w !== null && w >= load.bar + 2 * Math.min(...load.plates, Infinity) ? platesPerSide(w, load.bar, load.plates) : null;
  const plateLine = plateLoad
    ? [
        t("session.plates", { plates: plateLoad.perSide.map(numFine).join(" + ") }),
        t("session.platesBar", { bar: `${numFine(load.bar)} ${unit}` }),
        plateLoad.missing > 0 ? t("session.platesMissing", { missing: `${num(plateLoad.missing)} ${unit}` }) : "",
      ].filter(Boolean).join(" · ")
    : "";

  const q = query.trim().toLowerCase();
  // The journal's exercises first, then the built-in ones it does not hold yet.
  const pool = [...exercisesByUse(data), ...catalog(locale.lang).filter((e) => !data.exercises.some((x) => x.id === e.id))];
  const suggestions = pool.filter((e) => !order.includes(e.id) && (q === "" || e.name.toLowerCase().includes(q) || e.muscle.toLowerCase().includes(q))).slice(0, q ? 12 : 8);
  const exact = pool.some((e) => e.name.toLowerCase() === q);
  const warmups = exercise && !noLoad && sets.length === 0 && w !== null && w > 0
    ? warmupSets(w, exercise.kind === "libre" && load.plates.length ? 2 * Math.min(...load.plates) : stepFor(exercise.incrementKg, unit), exercise.kind === "libre" ? load.bar : 0)
    : [];
  const settings = exercise ? machineLine(exercise) : "";

  const header = (
    <View>
      <StatStrip session={session} live />
      <View className="mt-inset flex-row items-center gap-stack" accessibilityLabel={exercise ? t("session.exerciseOf", { n: position + 1, total: order.length }) : t("session.addExercise")}>
        {order.map((id, i) => (
          <View key={id} className={cn("flex-1 rounded-full", i === position ? "h-[8px] bg-primary" : i < position ? "h-[6px] bg-primary/50" : "h-[6px] bg-muted")} />
        ))}
        <View className={cn("w-[20px] rounded-full", position === order.length ? "h-[8px] bg-primary" : "h-[6px] bg-muted")} />
        <T w="b" className="text-[15px] text-primary" style={{ fontVariant: ["tabular-nums"] }}>{exercise ? `${position + 1}/${order.length}` : "+"}</T>
      </View>

      {exercise ? (
        <View className="mb-item mt-inset">
          <View className="flex-row items-center gap-stack">
            <View className="flex-1">
              {exercise.muscle ? <Eyebrow className="text-primary">{exercise.muscle}</Eyebrow> : null}
              <T w="x" accessibilityRole="header" className="text-[28px] leading-[34px]" style={{ letterSpacing: -0.5 }}>{exercise.name}</T>
            </View>
            {sets.length === 0 ? (
              <IconBtn sf="xmark" md="close" label={t("session.remove", { name: exercise.name })} onPress={() => setSetting(draftKey, added.filter((d) => d !== exercise.id).join(","))} />
            ) : null}
            <IconBtn sf="slider.horizontal.3" md="tune" tone="tonal" label={t("session.exerciseSettings", { name: exercise.name })} onPress={() => router.push(`/exercise/${exercise.id}`)} />
          </View>
          {settings ? <T className="mt-inline text-[15px] leading-[20px] text-muted-foreground">{settings}</T> : null}
          {target && prefs.suggestions ? (
            <View className="mt-item flex-row items-center gap-stack rounded-[22px] bg-card px-inset py-item">
              <Icon sf="arrow.up" md="arrow_upward" size={20} color={c.primary} />
              <View className="flex-1">
                <Eyebrow>{t("session.target")}</Eyebrow>
                <T w="b" style={{ fontVariant: ["tabular-nums"] }}>{`${targetText(target)}${reasonText(target) ? ` · ${reasonText(target)}` : ""}`}</T>
              </View>
            </View>
          ) : null}
          {previous.length > 0 ? (
            <T className="mt-stack text-[15px] leading-[20px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>{t("session.lastTime", { sets: previous.map(loadText).join(" · ") })}</T>
          ) : null}
          {warmups.length > 0 ? (
            <T className="mt-inline text-[15px] leading-[20px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>{t("session.warmup", { sets: warmups.map((s) => `${numFine(s.weightKg)} × ${s.reps}`).join(" · ") })}</T>
          ) : null}
        </View>
      ) : (
        <View className="mt-inset">
          <T w="x" accessibilityRole="header" className="text-[28px] leading-[34px]" style={{ letterSpacing: -0.5 }}>{t("session.addExercise")}</T>
          <Field
            className="mt-item"
            label={t("session.fieldLabel")}
            value={query}
            onChangeText={setQuery}
            placeholder={t("session.placeholder")}
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={() => {
              if (q && !exact) createExercise();
              else if (q && suggestions[0]) addExercise(suggestions[0].id);
            }}
          />
          <View className="mt-item flex-row flex-wrap gap-stack">
            {suggestions.map((e) => (
              <Chip key={e.id} label={e.name} onPress={() => addExercise(e.id)} />
            ))}
            {q && !exact ? <Chip label={t("session.create", { name: query.trim() })} selected onPress={createExercise} /> : null}
          </View>
        </View>
      )}
    </View>
  );

  const footer = (
    <View className="mt-group gap-stack">
      {exercise && sets.length === 0 ? <T className="mb-item text-muted-foreground">{t("session.firstSetHint")}</T> : null}
      <Pill variant="tonal" label={t("session.finish")} icon={{ sf: "flag", md: "flag" }} onPress={finish} />
      <Pill variant="text" label={t("session.delete")} onPress={removeSession} />
    </View>
  );

  return (
    <View className="flex-1 bg-background">
      <FlatList
        className="flex-1"
        data={sets}
        keyExtractor={(s) => s.id}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...content, paddingBottom: 32 }}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        renderItem={({ item, index: i }) => <SetLine index={i} row={item} onDelete={() => deleteSet(item)} />}
      />

      <View
        onLayout={(e) => setPanelHeight(e.nativeEvent.layout.height)}
        className="gap-item rounded-t-hero bg-card px-inset pt-inset"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        {rest ? (
          <View className="min-h-[64px] flex-row items-center gap-stack rounded-[22px] bg-accent py-stack pl-inset pr-stack">
            <View className="flex-1 flex-row items-baseline gap-stack">
              <Countdown
                to={new Date(rest.to)}
                size={28}
                weight="heavy"
                color={c.accentForeground}
                onEnd={() => {
                  success();
                  stopRest();
                  toast.show({ message: t("session.restDone") });
                }}
              />
              <Eyebrow className="text-accent-foreground">{t("home.rest")}</Eyebrow>
            </View>
            <RestButton label={`−${prefs.restStep}`} onPress={() => shiftRest(rest, -prefs.restStep)} />
            <RestButton label={`+${prefs.restStep}`} onPress={() => shiftRest(rest, prefs.restStep)} />
            <RestButton label={t("session.skip")} onPress={stopRest} />
          </View>
        ) : null}

        {exercise ? (
          <>
            <View className="flex-row gap-item">
              <Stepper label={t("session.weight")} unit={unit} value={input.w} onChange={(v) => setInput({ w: v })} onStep={(d) => step("w", d)} keyboard="decimal-pad" />
              <Stepper label={t("session.reps")} value={input.r} onChange={(v) => setInput({ r: v })} onStep={(d) => step("r", d)} keyboard="number-pad" />
            </View>
            {plateLine ? <T className="text-center text-[15px] leading-[20px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>{plateLine}</T> : null}
            {prefs.rpe ? (
              <View className="flex-row items-center gap-stack">
                <Eyebrow className="flex-1">{t("session.rpe")}</Eyebrow>
                {[6, 7, 8, 9, 10].map((n) => (
                  <Pressable
                    key={n}
                    accessibilityRole="button"
                    accessibilityLabel={t("session.rpeA11y", { n })}
                    accessibilityState={{ selected: rpe === n }}
                    onPress={() => {
                      tick();
                      setRpe(rpe === n ? null : n);
                    }}
                    className={cn("h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-70", rpe === n ? "bg-primary" : "bg-muted")}
                  >
                    <T w="b" className={cn("text-[15px]", rpe === n ? "text-primary-foreground" : "text-foreground")}>{String(n)}</T>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <View className="flex-row gap-inline" accessibilityRole="radiogroup" accessibilityLabel={t("set.kind")}>
              {SET_KINDS.map((k) => (
                <Pressable
                  key={k}
                  accessibilityRole="radio"
                  aria-checked={kind === k}
                  onPress={() => {
                    tick();
                    setKind(k);
                  }}
                  className={cn("min-h-[44px] flex-1 items-center justify-center rounded-full px-inline active:opacity-70", kind === k ? "bg-secondary" : "bg-muted")}
                >
                  <T w={kind === k ? "b" : "m"} numberOfLines={1} className={cn("text-[13px] leading-[18px]", kind === k ? "text-secondary-foreground" : "text-muted-foreground")}>{t(`set.${k}`)}</T>
                </Pressable>
              ))}
            </View>
            {startedAt ? (
              <View className="gap-stack">
                <View className="min-h-[56px] flex-row items-center gap-stack rounded-[22px] bg-accent py-inline pl-inset pr-inline">
                  <View className="flex-1 flex-row items-baseline gap-stack" accessibilityLabel={t("session.working")}>
                    <LiveTime date={startedAt} format="timer" size={28} weight="heavy" color={c.accentForeground} />
                    <Eyebrow className="text-accent-foreground">{t("session.working")}</Eyebrow>
                  </View>
                  <RestButton label={t("common.cancel")} a11y={t("session.cancelStart")} onPress={() => remove("settings", workKey)} />
                </View>
                <Pill size="lg" disabled={!valid} label={t("session.logSet", { n: sets.length + 1 })} icon={{ sf: "checkmark", md: "check" }} onPress={logSet} />
              </View>
            ) : (
              <View className="flex-row gap-stack">
                <Pill className="min-h-[60px] flex-1 px-3" label={t("session.startShort")} a11y={t("session.startSet", { n: sets.length + 1 })} icon={{ sf: "play.fill", md: "play_arrow" }} onPress={startSet} />
                <Pill className="min-h-[60px] flex-1 px-3" variant="tonal" disabled={!valid} label={t("session.logShort")} a11y={t("session.logSet", { n: sets.length + 1 })} icon={{ sf: "checkmark", md: "check" }} onPress={logSet} />
              </View>
            )}
          </>
        ) : null}

        <View className="flex-row gap-stack">
          {position > 0 ? <NavButton side="left" icon="back" eyebrow={t("session.previous")} name={nameAt(position - 1)} onPress={() => setIndex(position - 1)} /> : <View className="flex-1" />}
          {position < order.length - 1 ? (
            <NavButton side="right" icon="next" eyebrow={t("session.next")} name={nameAt(position + 1)} onPress={() => setIndex(position + 1)} />
          ) : position === order.length - 1 ? (
            <NavButton side="right" icon="add" eyebrow={t("session.then")} name={t("session.addExercise")} onPress={() => setIndex(order.length)} />
          ) : (
            <View className="flex-1" />
          )}
        </View>
      </View>
    </View>
  );
}

function RestButton({ label, a11y, onPress }: { label: string; a11y?: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y ?? t("session.restA11y", { label })} onPress={onPress} className="min-h-[48px] min-w-[48px] items-center justify-center rounded-full bg-accent-foreground/10 px-3 active:bg-accent-foreground/20">
      <T w="b" className="text-[15px] text-accent-foreground">{label}</T>
    </Pressable>
  );
}

function Summary({ session }: { session: Session }) {
  const data = useData();
  const now = useNow("minute");
  const content = usePushedContent();
  const stats = sessionStats(data, session, now);
  const removeSession = useRemoveSession(session, stats.sets);
  const order = sessionOrder(stats.sets, []);
  const records = sessionRecords(data, session.id);
  const prefs = usePrefs();
  const [heart, setHeart] = useState<"idle" | "busy" | "none">("idle");
  const zones: number[] = session.hrZones ? (JSON.parse(session.hrZones) as number[]) : [];
  const zoneTotal = Math.max(1, zones.reduce((n, z) => n + z, 0));

  return (
    <FlatList
      className="flex-1 bg-background"
      data={order}
      keyExtractor={(x) => x}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={content}
      ListHeaderComponent={
        <View>
          <Eyebrow className="text-primary">{t("session.wellDone")}</Eyebrow>
          <T w="x" accessibilityRole="header" className="mb-inset text-[34px] uppercase leading-[40px]" style={{ letterSpacing: -0.5 }}>{t("session.finished")}</T>
          <StatStrip session={session} live={false} />
          {session.avgHr && session.maxHr ? (
            <Panel className="mt-item">
              <Eyebrow>{t("heart.title")}</Eyebrow>
              <View className="mt-inline flex-row gap-inset">
                <Figure className="flex-1" value={String(session.avgHr)} unit={t("heart.bpm")} label={t("heart.avg")} size={28} />
                <Figure className="flex-1" value={String(session.maxHr)} unit={t("heart.bpm")} label={t("heart.max")} size={28} />
              </View>
              <View className="mt-item gap-stack">
                {zones.map((sec, i) => (
                  <View key={i} className="flex-row items-center gap-stack" accessibilityLabel={`${t("heart.zone", { n: i + 1 })}, ${minutesLabel(sec / 60)}`}>
                    <T className="w-[64px] text-[13px] leading-[18px] text-muted-foreground">{t("heart.zone", { n: i + 1 })}</T>
                    <View className="h-[10px] flex-1 overflow-hidden rounded-full bg-muted">
                      <View className="h-[10px] rounded-full bg-primary" style={{ width: `${(sec / zoneTotal) * 100}%`, opacity: 0.4 + i * 0.15 }} />
                    </View>
                    <T w="m" className="w-[56px] text-right text-[13px] leading-[18px]" style={{ fontVariant: ["tabular-nums"] }}>{minutesLabel(sec / 60)}</T>
                  </View>
                ))}
              </View>
            </Panel>
          ) : prefs.heartRate && session.endedAt ? (
            <Panel className="mt-item">
              <Eyebrow>{t("heart.title")}</Eyebrow>
              {heart === "none" ? <T accessibilityLiveRegion="polite" className="mt-inline text-muted-foreground">{t("heart.none")}</T> : null}
              <Pill
                className="mt-item self-start"
                variant="tonal"
                disabled={heart === "busy"}
                label={heart === "busy" ? t("heart.reading") : t("heart.read")}
                icon={{ sf: "heart", md: "favorite" }}
                onPress={() => {
                  setHeart("busy");
                  void saveHeart(session, session.endedAt ?? "", prefs.maxHr).then((found) => setHeart(found ? "idle" : "none"));
                }}
              />
            </Panel>
          ) : null}
          {records.length > 0 ? (
            <View className="mt-item flex-row flex-wrap gap-stack">
              {records.map(({ exercise, record }) => (
                <View key={`${exercise.id}-${record.kind}-${record.reps ?? 0}`} className="rounded-[22px] bg-accent px-inset py-item">
                  <T w="b" className="text-[15px] leading-[20px] text-accent-foreground">
                    {`${t(`record.${record.kind}`)}${record.reps ? t("record.atReps", { n: record.reps }) : ""} · ${wNum(record.value)}`}
                  </T>
                  <T className="text-[13px] leading-[18px] text-accent-foreground">{exercise.name}</T>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      }
      ListFooterComponent={
        <View className="mt-group items-center gap-inset">
          <T w="x" className="text-[22px] text-primary" style={{ letterSpacing: -0.5 }}>Featness</T>
          <Pill variant="danger" label={t("session.delete")} onPress={removeSession} />
        </View>
      }
      renderItem={({ item }) => {
        const exercise = data.exercises.find((e) => e.id === item);
        if (!exercise) return <View />;
        const sets = stats.sets.filter((s) => s.exerciseId === item);
        const after = nextOverload(counted(sets), exercise);
        return (
          <View className="mt-group">
            <Pressable accessibilityRole="button" accessibilityLabel={t("session.rowA11y", { name: exercise.name })} onPress={() => router.push(`/exercise/${exercise.id}`)} className="mb-item min-h-[48px] flex-row items-center gap-stack active:opacity-70">
              <View className="flex-1">
                {exercise.muscle ? <Eyebrow className="text-primary">{exercise.muscle}</Eyebrow> : null}
                <T w="x" className="text-[22px] leading-[28px]">{exercise.name}</T>
              </View>
              <T w="b" className="text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>{weight(tonnage(sets))}</T>
            </Pressable>
            {sets.map((row, i) => (
              <SetLine key={row.id} index={i} row={row} />
            ))}
            {after && prefs.suggestions ? <T className="text-[15px] text-muted-foreground">{`${t("session.nextTime", { target: targetText(after) })}${reasonText(after) ? `, ${reasonText(after)}` : ""}`}</T> : null}
          </View>
        );
      }}
    />
  );
}
