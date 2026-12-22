import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chip, Eyebrow, Field, Figure, font, Icon, IconBtn, Panel, Pill, T } from "@/components/m3";
import { Countdown, LiveTime, useNow } from "@/components/native";
import { useToast, useToastClearance } from "@/components/ui/Toast";
import { dayKey } from "@/lib/db/seed";
import { deleteSession, newId, put, remove, setSetting, useData } from "@/lib/db/store";
import type { Exercise, Session, SetRow } from "@/lib/db/types";
import { nextOverload, type OverloadTarget } from "@/lib/engine/overload";
import { setTonnage, tonnage } from "@/lib/engine/pr";
import { adaptiveRest } from "@/lib/engine/rest";
import { clock, dayLabel, num, parseNum } from "@/lib/format";
import { success, tick } from "@/lib/haptics";
import { shiftRest, startRest, stopRest, useRestTimer } from "@/lib/restTimer";
import { usePushedContent } from "@/lib/screen";
import { exercisesByUse, overloadFor, sessionOrder, sessionRecords, sessionStats } from "@/lib/stats";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const REASON = { debut: "", charge: "on monte la charge", reps: "une répétition de plus", allegement: "on allège pour repartir" };
const RECORD = { "1rm": "1RM estimé", reps: "Charge record", tonnage: "Tonnage record", densite: "Densité record" };

const targetText = (t: OverloadTarget) => `${num(t.weightKg)} kg × ${t.reps}`;
const restText = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
const machineLine = (e: Exercise) => [e.seat && `siège ${e.seat}`, e.backrest && `dossier ${e.backrest}`, e.grip, e.range].filter(Boolean).join(" · ");

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const now = useNow("minute");
  const session = data.sessions.find((s) => s.id === id);
  if (!session) {
    return (
      <View className="flex-1 items-center justify-center gap-item bg-background p-margin">
        <T className="text-center text-muted-foreground">Cette séance n'existe plus.</T>
        <Pill label="Retour aux séances" onPress={() => router.replace("/")} />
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
      message: "Séance supprimée",
      action: {
        label: "Annuler",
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
        <Figure className="flex-1" value={num(stats.tonnageKg)} unit="kg" label="tonnage" size={22} />
        <View>
          <LiveTime date={new Date(session.startedAt)} format="timer" size={22} weight="heavy" />
          <T className="text-[13px] leading-[18px] text-muted-foreground">durée</T>
        </View>
        <Figure value={stats.avgRestSec ? restText(stats.avgRestSec) : "–"} label="repos moyen" size={22} />
      </View>
    );
  }
  return (
    <Panel>
      <Eyebrow>Tonnage de la séance</Eyebrow>
      <View className="flex-row items-baseline gap-inline">
        <T w="x" className="text-[44px] leading-[52px]" style={{ letterSpacing: -1, fontVariant: ["tabular-nums"] }}>{num(stats.tonnageKg)}</T>
        <T w="sb" className="text-muted-foreground">kg</T>
      </View>
      <View className="mt-stack flex-row gap-inset">
        <View className="flex-1">
          <Figure value={num(Math.round(stats.minutes))} unit="min" size={22} />
          <T className="text-[13px] leading-[18px] text-muted-foreground">durée</T>
        </View>
        <Figure className="flex-1" value={num(stats.density)} unit="kg/min" label="densité" size={22} />
        <Figure className="flex-1" value={stats.avgRestSec ? restText(stats.avgRestSec) : "–"} label="repos moyen" size={22} />
      </View>
    </Panel>
  );
}

/** Une série notée : son numéro, sa charge, son tonnage. */
function SetLine({ index, row, onDelete }: { index: number; row: SetRow; onDelete?: () => void }) {
  const c = useThemeColors();
  return (
    <View className="mb-stack min-h-[64px] flex-row items-center gap-item rounded-[22px] bg-secondary py-stack pl-item pr-stack">
      <View className="h-[40px] w-[40px] items-center justify-center rounded-full bg-secondary-foreground/10">
        <T w="b" className="text-secondary-foreground">{String(index + 1)}</T>
      </View>
      <T w="b" className="flex-1 text-[20px] leading-[26px] text-secondary-foreground" style={{ fontVariant: ["tabular-nums"] }}>{`${num(row.weightKg)} kg × ${row.reps}`}</T>
      <T w="m" className="text-[15px] text-secondary-foreground" style={{ fontVariant: ["tabular-nums"] }}>{`${num(setTonnage(row))} kg`}</T>
      {onDelete ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Supprimer la série ${index + 1}`} onPress={onDelete} className="h-[48px] w-[48px] items-center justify-center rounded-full active:bg-secondary-foreground/10">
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
      accessibilityLabel={`${label} ${dir > 0 ? "plus" : "moins"}`}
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
          style={{ fontFamily: font.x, fontVariant: ["tabular-nums"] }}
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
  const nameAt = (i: number) => data.exercises.find((e) => e.id === order[i])?.name ?? "Exercice";

  const [inputs, setInputs] = useState<Record<string, { w: string; r: string }>>({});
  const [query, setQuery] = useState("");
  const [panelHeight, setPanelHeight] = useState(0);
  useToastClearance(Math.max(0, panelHeight - insets.bottom));

  const sets = exercise ? stats.sets.filter((s) => s.exerciseId === exercise.id) : [];
  const target = exercise ? overloadFor(data, exercise, session.id) : null;
  const lastSet = sets[sets.length - 1];
  const fallback = lastSet ? { w: num(lastSet.weightKg), r: String(lastSet.reps) } : target ? { w: num(target.weightKg), r: String(target.reps) } : { w: "", r: "" };
  const input = (exercise && inputs[exercise.id]) || fallback;
  const setInput = (patch: Partial<{ w: string; r: string }>) => exercise && setInputs((old) => ({ ...old, [exercise.id]: { ...input, ...patch } }));
  const w = parseNum(input.w);
  const r = parseNum(input.r);
  const valid = w !== null && w > 0 && r !== null && r > 0 && Number.isInteger(r);
  const lastNight = data.sleep.find((s) => s.date === dayKey(new Date(session.startedAt)));

  const addExercise = (exerciseId: string) => {
    const at = order.indexOf(exerciseId);
    if (at < 0) setSetting(draftKey, [...added, exerciseId].join(","));
    setIndex(at < 0 ? order.length : at);
    setQuery("");
  };

  const createExercise = () => {
    const name = query.trim();
    if (!name) return;
    const created: Exercise = {
      id: newId("ex"), name, kind: "machine", muscle: "", repMin: 8, repMax: 12, incrementKg: 2.5, restSec: 0,
      seat: "", backrest: "", grip: "", range: "", machineNotes: "", pain: 0, mobility: 3, bodyNotes: "",
    };
    put("exercises", created);
    addExercise(created.id);
  };

  const logSet = () => {
    if (!exercise || !valid) return;
    const at = new Date();
    const previous = stats.sets[stats.sets.length - 1];
    const gap = previous ? Math.round((at.getTime() - new Date(previous.doneAt).getTime()) / 1000) : 0;
    put("sets", {
      id: newId("set"), sessionId: session.id, exerciseId: exercise.id, reps: r, weightKg: w, doneAt: at.toISOString(),
      // Au-delà d'un quart d'heure, ce n'est plus un repos entre deux séries.
      restSec: gap > 0 && gap <= 900 ? gap : 0,
    });
    success();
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

  const step = (field: "w" | "r", dir: 1 | -1) => {
    if (!exercise) return;
    if (field === "w") setInput({ w: num(Math.max(0, Math.round(((w ?? 0) + dir * exercise.incrementKg) * 100) / 100)) });
    else setInput({ r: String(Math.max(1, Math.round(r ?? 0) + dir)) });
  };

  const q = query.trim().toLowerCase();
  const suggestions = exercisesByUse(data).filter((e) => !order.includes(e.id) && (q === "" || e.name.toLowerCase().includes(q))).slice(0, 8);
  const exact = data.exercises.some((e) => e.name.toLowerCase() === q);
  const settings = exercise ? machineLine(exercise) : "";

  const header = (
    <View>
      <StatStrip session={session} live />
      <View className="mt-inset flex-row items-center gap-stack" accessibilityLabel={exercise ? `Exercice ${position + 1} sur ${order.length}` : "Ajouter un exercice"}>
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
              <IconBtn sf="xmark" md="close" label={`Retirer ${exercise.name}`} onPress={() => setSetting(draftKey, added.filter((d) => d !== exercise.id).join(","))} />
            ) : null}
            <IconBtn sf="slider.horizontal.3" md="tune" tone="tonal" label={`Réglages de ${exercise.name}`} onPress={() => router.push(`/exercise/${exercise.id}`)} />
          </View>
          {settings ? <T className="mt-inline text-[15px] leading-[20px] text-muted-foreground">{settings}</T> : null}
          {target ? (
            <View className="mt-item flex-row items-center gap-stack rounded-[22px] bg-card px-inset py-item">
              <Icon sf="arrow.up" md="arrow_upward" size={20} color={c.primary} />
              <View className="flex-1">
                <Eyebrow>Objectif</Eyebrow>
                <T w="b" style={{ fontVariant: ["tabular-nums"] }}>{`${targetText(target)}${REASON[target.reason] ? ` · ${REASON[target.reason]}` : ""}`}</T>
              </View>
            </View>
          ) : null}
        </View>
      ) : (
        <View className="mt-inset">
          <T w="x" accessibilityRole="header" className="text-[28px] leading-[34px]" style={{ letterSpacing: -0.5 }}>Ajouter un exercice</T>
          <Field
            className="mt-item"
            label="Machine ou exercice"
            value={query}
            onChangeText={setQuery}
            placeholder="Tirage, presse, curl…"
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
            {q && !exact ? <Chip label={`Créer « ${query.trim()} »`} selected onPress={createExercise} /> : null}
          </View>
        </View>
      )}
    </View>
  );

  const footer = (
    <View className="mt-group gap-stack">
      {exercise && sets.length === 0 ? <T className="mb-item text-muted-foreground">Règle la charge et les répétitions en bas, puis valide ta première série.</T> : null}
      <Pill variant="tonal" label="Terminer la séance" icon={{ sf: "flag", md: "flag" }} onPress={finish} />
      <Pill variant="text" label="Supprimer la séance" onPress={removeSession} />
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
                  toast.show({ message: "Repos terminé, à toi" });
                }}
              />
              <Eyebrow className="text-accent-foreground">Repos</Eyebrow>
            </View>
            <RestButton label="−15" onPress={() => shiftRest(rest, -15)} />
            <RestButton label="+15" onPress={() => shiftRest(rest, 15)} />
            <RestButton label="Passer" onPress={stopRest} />
          </View>
        ) : null}

        {exercise ? (
          <>
            <View className="flex-row gap-item">
              <Stepper label="Poids" unit="kg" value={input.w} onChange={(v) => setInput({ w: v })} onStep={(d) => step("w", d)} keyboard="decimal-pad" />
              <Stepper label="Reps" value={input.r} onChange={(v) => setInput({ r: v })} onStep={(d) => step("r", d)} keyboard="number-pad" />
            </View>
            <Pill size="lg" disabled={!valid} label={`Valider la série ${sets.length + 1}`} icon={{ sf: "checkmark", md: "check" }} onPress={logSet} />
          </>
        ) : null}

        <View className="flex-row gap-stack">
          {position > 0 ? <NavButton side="left" icon="back" eyebrow="Précédent" name={nameAt(position - 1)} onPress={() => setIndex(position - 1)} /> : <View className="flex-1" />}
          {position < order.length - 1 ? (
            <NavButton side="right" icon="next" eyebrow="Suivant" name={nameAt(position + 1)} onPress={() => setIndex(position + 1)} />
          ) : position === order.length - 1 ? (
            <NavButton side="right" icon="add" eyebrow="Ensuite" name="Ajouter un exercice" onPress={() => setIndex(order.length)} />
          ) : (
            <View className="flex-1" />
          )}
        </View>
      </View>
    </View>
  );
}

function RestButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Repos ${label}`} onPress={onPress} className="min-h-[48px] min-w-[48px] items-center justify-center rounded-full bg-accent-foreground/10 px-3 active:bg-accent-foreground/20">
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

  return (
    <FlatList
      className="flex-1 bg-background"
      data={order}
      keyExtractor={(x) => x}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={content}
      ListHeaderComponent={
        <View>
          <Eyebrow className="text-primary">Bien joué</Eyebrow>
          <T w="x" accessibilityRole="header" className="mb-inset text-[34px] uppercase leading-[40px]" style={{ letterSpacing: -0.5 }}>Séance terminée</T>
          <StatStrip session={session} live={false} />
          {records.length > 0 ? (
            <View className="mt-item flex-row flex-wrap gap-stack">
              {records.map(({ exercise, record }) => (
                <View key={`${exercise.id}-${record.kind}-${record.reps ?? 0}`} className="rounded-[22px] bg-accent px-inset py-item">
                  <T w="b" className="text-[15px] leading-[20px] text-accent-foreground">
                    {`${RECORD[record.kind]}${record.reps ? ` sur ${record.reps} reps` : ""} · ${num(record.value)}`}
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
          <Pill variant="danger" label="Supprimer la séance" onPress={removeSession} />
        </View>
      }
      renderItem={({ item }) => {
        const exercise = data.exercises.find((e) => e.id === item);
        if (!exercise) return <View />;
        const sets = stats.sets.filter((s) => s.exerciseId === item);
        const after = nextOverload(sets, exercise);
        return (
          <View className="mt-group">
            <Pressable accessibilityRole="button" accessibilityLabel={`${exercise.name}, records et réglages`} onPress={() => router.push(`/exercise/${exercise.id}`)} className="mb-item min-h-[48px] flex-row items-center gap-stack active:opacity-70">
              <View className="flex-1">
                {exercise.muscle ? <Eyebrow className="text-primary">{exercise.muscle}</Eyebrow> : null}
                <T w="x" className="text-[22px] leading-[28px]">{exercise.name}</T>
              </View>
              <T w="b" className="text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>{`${num(tonnage(sets))} kg`}</T>
            </Pressable>
            {sets.map((row, i) => (
              <SetLine key={row.id} index={i} row={row} />
            ))}
            {after ? <T className="text-[15px] text-muted-foreground">{`Prochaine fois : ${targetText(after)}${REASON[after.reason] ? `, ${REASON[after.reason]}` : ""}`}</T> : null}
          </View>
        );
      }}
    />
  );
}
