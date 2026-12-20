import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chip, Field, Figure, Icon, IconBtn, Pill, SectionTitle, T } from "@/components/m3";
import { Countdown, LiveTime, useNow } from "@/components/native";
import { useToast } from "@/components/ui/Toast";
import { dayKey } from "@/lib/db/seed";
import { deleteSession, newId, put, remove, setSetting, useData } from "@/lib/db/store";
import type { Exercise, Session, SetRow } from "@/lib/db/types";
import { nextOverload, type OverloadTarget } from "@/lib/engine/overload";
import { setTonnage, tonnage } from "@/lib/engine/pr";
import { adaptiveRest } from "@/lib/engine/rest";
import { clock, dayLabel, num, parseNum } from "@/lib/format";
import { success } from "@/lib/haptics";
import { shiftRest, startRest, stopRest, useRestTimer } from "@/lib/restTimer";
import { usePushedContent } from "@/lib/screen";
import { exercisesByUse, overloadFor, sessionRecords, sessionStats } from "@/lib/stats";
import { useThemeColors } from "@/lib/theme";

const REASON = { debut: "", charge: "on monte la charge", reps: "une répétition de plus", allegement: "on allège pour repartir" };
const RECORD = { "1rm": "1RM estimé", reps: "Charge record", tonnage: "Tonnage record", densite: "Densité record" };

function targetText(t: OverloadTarget) {
  return `${num(t.weightKg)} kg × ${t.reps}`;
}

function restText(sec: number) {
  return sec >= 60 ? `${Math.floor(sec / 60)} min ${String(sec % 60).padStart(2, "0")}` : `${sec} s`;
}

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const now = useNow("minute");
  const content = usePushedContent();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const c = useThemeColors();
  const rest = useRestTimer();
  const [query, setQuery] = useState("");

  const session = data.sessions.find((s) => s.id === id);
  if (!session) {
    return (
      <View className="flex-1 items-center justify-center gap-item bg-background p-margin">
        <T className="text-center text-muted-foreground">Cette séance n'existe plus.</T>
        <Pill label="Retour aux séances" onPress={() => router.replace("/")} />
      </View>
    );
  }

  const open = !session.endedAt;
  const stats = sessionStats(data, session, now);
  const draftKey = `draft:${session.id}`;
  const drafts = (data.settings.find((s) => s.id === draftKey)?.value ?? "").split(",").filter(Boolean);
  const ids = [...new Set([...stats.sets.map((s) => s.exerciseId), ...drafts])];
  const records = open ? [] : sessionRecords(data, session.id);
  const start = new Date(session.startedAt);
  const lastNight = data.sleep.find((s) => s.date === dayKey(start));

  const addExercise = (exerciseId: string) => {
    if (!ids.includes(exerciseId)) setSetting(draftKey, [...drafts, exerciseId].join(","));
    setQuery("");
  };

  const createExercise = () => {
    const name = query.trim();
    if (!name) return;
    const exercise: Exercise = {
      id: newId("ex"), name, kind: "machine", muscle: "", repMin: 8, repMax: 12, incrementKg: 2.5, restSec: 0,
      seat: "", backrest: "", grip: "", range: "", machineNotes: "", pain: 0, mobility: 3, bodyNotes: "",
    };
    put("exercises", exercise);
    addExercise(exercise.id);
  };

  const logSet = (exercise: Exercise, weightKg: number, reps: number, target: OverloadTarget | null) => {
    const at = new Date();
    const previous = stats.sets[stats.sets.length - 1];
    const gap = previous ? Math.round((at.getTime() - new Date(previous.doneAt).getTime()) / 1000) : 0;
    put("sets", {
      id: newId("set"), sessionId: session.id, exerciseId: exercise.id, reps, weightKg, doneAt: at.toISOString(),
      // Au-delà d'un quart d'heure, ce n'est plus un repos entre deux séries.
      restSec: gap > 0 && gap <= 900 ? gap : 0,
    });
    const setNumber = stats.sets.filter((s) => s.exerciseId === exercise.id).length + 1;
    const seconds = adaptiveRest({
      reps,
      setNumber,
      baseSec: exercise.restSec,
      sleepHours: lastNight ? lastNight.totalMin / 60 : undefined,
      missedTarget: reps < (target?.reps ?? exercise.repMin),
    });
    startRest(seconds, exercise.id);
  };

  const deleteSet = (row: SetRow) => {
    remove("sets", row.id);
    toast.show({ message: "Série supprimée", action: { label: "Annuler", onPress: () => put("sets", row) } });
  };

  const finish = () => {
    stopRest();
    remove("settings", draftKey);
    put("sessions", { ...session, endedAt: new Date().toISOString() });
    success();
  };

  const removeSession = (s: Session) => {
    const sets = stats.sets;
    deleteSession(s);
    router.back();
    toast.show({
      message: "Séance supprimée",
      action: { label: "Annuler", onPress: () => { put("sessions", s); for (const row of sets) put("sets", row); } },
    });
  };

  const q = query.trim().toLowerCase();
  const suggestions = exercisesByUse(data)
    .filter((e) => !ids.includes(e.id) && (q === "" || e.name.toLowerCase().includes(q)))
    .slice(0, 6);
  const exact = data.exercises.some((e) => e.name.toLowerCase() === q);

  const header = (
    <View>
      {open ? null : (
        <View className="mb-inset">
          <T w="x" className="text-[34px] leading-[41px]" style={{ letterSpacing: -0.5 }}>Séance terminée</T>
          {records.length > 0 ? (
            <View className="mt-item flex-row flex-wrap gap-stack">
              {records.map(({ exercise, record }) => (
                <View key={`${exercise.id}-${record.kind}-${record.reps ?? 0}`} className="rounded-control bg-accent px-inset py-stack">
                  <T w="sb" className="text-[15px] leading-[20px] text-accent-foreground">
                    {`${RECORD[record.kind]}${record.reps ? ` sur ${record.reps} reps` : ""} · ${num(record.value)}`}
                  </T>
                  <T className="text-[13px] leading-[18px] text-accent-foreground">{exercise.name}</T>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      )}
      <View className="flex-row items-baseline gap-inline">
        <T w="x" className="text-[64px] leading-[76px]" style={{ letterSpacing: -2, fontVariant: ["tabular-nums"] }}>{num(stats.tonnageKg)}</T>
        <T w="sb" className="text-[22px] text-muted-foreground">kg</T>
      </View>
      <T className="text-[15px] text-muted-foreground">tonnage de la séance</T>
      <View className="mt-inset flex-row gap-inset">
        <View className="flex-1">
          {open ? (
            <LiveTime date={start} format="timer" size={22} weight="heavy" />
          ) : (
            <Figure value={num(Math.round(stats.minutes))} unit="min" size={22} />
          )}
          <T className="text-[13px] leading-[18px] text-muted-foreground">durée</T>
        </View>
        <Figure className="flex-1" value={num(stats.density)} unit="kg/min" label="densité" size={22} />
        <Figure className="flex-1" value={stats.avgRestSec ? restText(stats.avgRestSec) : "–"} label="repos moyen" size={22} />
      </View>
    </View>
  );

  const footer = (
    <View>
      {open ? (
        <View>
          <SectionTitle>Ajouter un exercice</SectionTitle>
          <Field label="Machine ou exercice" value={query} onChangeText={setQuery} placeholder="Tirage, presse, curl…" autoCorrect={false} returnKeyType="done" onSubmitEditing={() => { if (q && !exact) createExercise(); else if (q && suggestions[0]) addExercise(suggestions[0].id); }} />
          <View className="mt-item flex-row flex-wrap gap-stack">
            {suggestions.map((e) => (
              <Chip key={e.id} label={e.name} onPress={() => addExercise(e.id)} />
            ))}
            {q && !exact ? <Chip label={`Créer « ${query.trim()} »`} selected onPress={createExercise} /> : null}
          </View>
          <Pill className="mt-group" size="lg" variant={stats.sets.length ? "filled" : "tonal"} label="Terminer la séance" icon={{ sf: "checkmark", md: "check" }} onPress={finish} />
        </View>
      ) : (
        <View className="mt-group items-center gap-inset">
          <T w="x" className="text-[22px] text-primary" style={{ letterSpacing: -0.5 }}>Featness</T>
          <Pill variant="danger" label="Supprimer la séance" onPress={() => removeSession(session)} />
        </View>
      )}
    </View>
  );

  const restBar = 104;
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={{ title: `${dayLabel(start, now)} · ${clock(start)}` }} />
      <FlatList
        className="flex-1 bg-background"
        data={ids}
        keyExtractor={(x) => x}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...content, paddingBottom: content.paddingBottom + (open && rest ? restBar : 0) }}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        renderItem={({ item }) => {
          const exercise = data.exercises.find((e) => e.id === item);
          if (!exercise) return <View />;
          const sets = stats.sets.filter((s) => s.exerciseId === item);
          return (
            <ExerciseBlock
              exercise={exercise}
              sets={sets}
              open={open}
              target={overloadFor(data, exercise, session.id)}
              onLog={logSet}
              onDelete={deleteSet}
              onDrop={() => setSetting(draftKey, drafts.filter((d) => d !== item).join(","))}
            />
          );
        }}
      />
      {open && rest ? (
        <View className="absolute left-0 right-0 px-margin" style={{ bottom: insets.bottom + 12 }}>
          <View className="min-h-[80px] flex-row items-center gap-item rounded-hero bg-accent px-margin py-item" style={{ boxShadow: "0 6px 16px rgba(0,0,0,0.18)" }}>
            <View className="flex-1">
              <T w="m" className="text-[13px] leading-[18px] text-accent-foreground">Repos</T>
              <Countdown
                to={new Date(rest.to)}
                size={34}
                weight="heavy"
                color={c.accentForeground}
                onEnd={() => {
                  success();
                  stopRest();
                  toast.show({ message: "Repos terminé, à toi" });
                }}
              />
            </View>
            <RestButton label="−15" onPress={() => shiftRest(rest, -15)} />
            <RestButton label="+15" onPress={() => shiftRest(rest, 15)} />
            <RestButton label="Passer" onPress={stopRest} />
          </View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

function RestButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Repos ${label}`} onPress={onPress} className="min-h-[48px] min-w-[48px] items-center justify-center rounded-full bg-accent-foreground/10 px-3 active:bg-accent-foreground/20">
      <T w="sb" className="text-[15px] text-accent-foreground">{label}</T>
    </Pressable>
  );
}

interface BlockProps {
  exercise: Exercise;
  sets: SetRow[];
  open: boolean;
  target: OverloadTarget | null;
  onLog: (exercise: Exercise, weightKg: number, reps: number, target: OverloadTarget | null) => void;
  onDelete: (row: SetRow) => void;
  onDrop: () => void;
}

function ExerciseBlock({ exercise, sets, open, target, onLog, onDelete, onDrop }: BlockProps) {
  const c = useThemeColors();
  const last = sets[sets.length - 1];
  const [weight, setWeight] = useState(() => (last ? num(last.weightKg) : target ? num(target.weightKg) : ""));
  const [reps, setReps] = useState(() => (last ? String(last.reps) : target ? String(target.reps) : ""));
  const w = parseNum(weight);
  const r = parseNum(reps);
  const valid = w !== null && w > 0 && r !== null && r > 0 && Number.isInteger(r);
  const settings = [exercise.seat && `siège ${exercise.seat}`, exercise.backrest && `dossier ${exercise.backrest}`, exercise.grip].filter(Boolean).join(" · ");
  const after = open ? null : nextOverload(sets, exercise);

  return (
    <View className="mt-group">
      <View className="flex-row items-center gap-stack">
        <Pressable accessibilityRole="button" accessibilityLabel={`${exercise.name}, réglages`} onPress={() => router.push(`/exercise/${exercise.id}`)} className="min-h-[48px] flex-1 justify-center active:opacity-70">
          <T w="b" className="text-[22px] leading-[28px]">{exercise.name}</T>
          {settings ? <T className="text-[13px] leading-[18px] text-muted-foreground">{settings}</T> : null}
        </Pressable>
        {open && sets.length === 0 ? <IconBtn sf="xmark" md="close" label={`Retirer ${exercise.name}`} tone="plain" onPress={onDrop} /> : null}
        <T w="sb" className="text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>{num(tonnage(sets))} kg</T>
      </View>

      {open && target ? (
        <View className="mt-stack flex-row items-center gap-stack self-start rounded-full bg-secondary px-inset py-stack">
          <Icon sf="arrow.up" md="arrow_upward" size={16} color={c.secondaryForeground} />
          <T w="sb" className="text-[15px] leading-[20px] text-secondary-foreground">
            {`Objectif ${targetText(target)}${REASON[target.reason] ? ` · ${REASON[target.reason]}` : ""}`}
          </T>
        </View>
      ) : null}

      {sets.length > 0 ? (
        <View className="mt-item rounded-card bg-card px-inset">
          {sets.map((row, i) => (
            <View key={row.id} className={i > 0 ? "min-h-[52px] flex-row items-center gap-item border-t-hairline border-border" : "min-h-[52px] flex-row items-center gap-item"}>
              <T w="sb" className="w-[20px] text-muted-foreground">{String(i + 1)}</T>
              <T w="sb" className="flex-1" style={{ fontVariant: ["tabular-nums"] }}>{`${num(row.weightKg)} kg × ${row.reps}`}</T>
              <T className="text-[15px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>{num(setTonnage(row))} kg</T>
              {open ? (
                <Pressable accessibilityRole="button" accessibilityLabel={`Supprimer la série ${i + 1}`} hitSlop={12} onPress={() => onDelete(row)} className="active:opacity-60">
                  <Icon sf="xmark" md="close" size={20} color={c.mutedForeground} />
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}

      {open ? (
        <View className="mt-item flex-row items-center gap-stack">
          <Field className="flex-1" big label="Poids" unit="kg" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" selectTextOnFocus />
          <Field className="flex-1" big label="Reps" value={reps} onChangeText={setReps} keyboardType="number-pad" selectTextOnFocus />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Valider la série de ${exercise.name}`}
            accessibilityState={{ disabled: !valid }}
            disabled={!valid}
            onPress={() => valid && onLog(exercise, w, r, target)}
            className={valid ? "h-[72px] w-[72px] items-center justify-center rounded-hero bg-primary active:opacity-85" : "h-[72px] w-[72px] items-center justify-center rounded-hero bg-muted"}
          >
            <Icon sf="checkmark" md="check" size={30} color={valid ? c.primaryForeground : c.mutedForeground} />
          </Pressable>
        </View>
      ) : after ? (
        <T className="mt-item text-[15px] text-muted-foreground">{`Prochaine fois : ${targetText(after)}${REASON[after.reason] ? `, ${REASON[after.reason]}` : ""}`}</T>
      ) : null}
    </View>
  );
}
