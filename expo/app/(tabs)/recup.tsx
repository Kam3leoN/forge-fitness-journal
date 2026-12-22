import { router } from "expo-router";
import { FlatList, Pressable, View } from "react-native";

import { DateTile, Eyebrow, Figure, Icon, IconBtn, PageHeader, Panel, Pill, T } from "@/components/m3";
import { useNow } from "@/components/native";
import { useToast } from "@/components/ui/Toast";
import { put, remove, useData } from "@/lib/db/store";
import type { RecoveryEntry } from "@/lib/db/types";
import { formatDuration } from "@/lib/engine/time";
import { dayLabel, fromDayKey, weekdayShort } from "@/lib/format";
import { useTabContent } from "@/lib/screen";
import { sessionStats } from "@/lib/stats";
import { useThemeColors } from "@/lib/theme";

export default function RecoveryScreen() {
  const data = useData();
  const content = useTabContent();
  const now = useNow("minute");
  const toast = useToast();
  const c = useThemeColors();

  const entries = [...data.recovery].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const done = data.sessions.filter((s) => s.endedAt).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const lastSession = done[0];
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const restDays = lastSession
    ? Math.max(0, Math.round((today - new Date(new Date(lastSession.startedAt).setHours(0, 0, 0, 0)).getTime()) / 86400000))
    : null;
  const training = data.sessions.some((s) => !s.endedAt);
  const lastNight = [...data.sleep].sort((a, b) => b.date.localeCompare(a.date))[0];
  const avgRest = lastSession ? sessionStats(data, lastSession, now).avgRestSec : 0;

  const drop = (entry: RecoveryEntry) => {
    remove("recovery", entry.id);
    toast.show({ message: "Note supprimée", action: { label: "Annuler", onPress: () => put("recovery", entry) } });
  };

  return (
    <FlatList
      className="flex-1 bg-background"
      data={entries}
      keyExtractor={(e) => e.id}
      contentContainerStyle={content}
      contentInsetAdjustmentBehavior="automatic"
      ItemSeparatorComponent={() => <View className="h-stack" />}
      ListEmptyComponent={
        <Panel>
          <T className="text-muted-foreground">Étirements, suspension, marche : note ici ce qui t'aide à récupérer.</T>
          <Pill className="mt-inset" label="Noter" icon={{ sf: "plus", md: "add" }} onPress={() => router.push("/recovery")} />
        </Panel>
      }
      ListHeaderComponent={
        <View>
          <PageHeader
            icon={{ sf: "moon.zzz", md: "bedtime" }}
            eyebrow="Repos et décompression"
            title="Récup"
            action={<IconBtn sf="plus" md="add" tone="filled" label="Noter une récupération" onPress={() => router.push("/recovery")} />}
          />
          <Panel tone="tonal">
            <Eyebrow className="text-secondary-foreground">Repos entre les séances</Eyebrow>
            <T w="x" className="text-[34px] leading-[40px] text-secondary-foreground" style={{ letterSpacing: -0.5 }}>
              {training ? "Séance en cours" : restDays === null ? "Pas encore de séance" : restDays === 0 ? "Séance faite" : `${restDays} ${restDays > 1 ? "jours" : "jour"} de repos`}
            </T>
            <T className="text-[15px] leading-[20px] text-secondary-foreground">
              {lastSession ? `Dernière séance ${dayLabel(new Date(lastSession.startedAt), now)}` : "Ton repos entre les séances se compte ici"}
            </T>
          </Panel>
          <View className="mt-item flex-row gap-item">
            <Panel className="flex-1">
              <Figure value={lastNight ? formatDuration(lastNight.totalMin) : "–"} label="dernière nuit" size={22} />
            </Panel>
            <Panel className="flex-1">
              <Figure value={avgRest ? `${Math.floor(avgRest / 60)} min ${String(avgRest % 60).padStart(2, "0")}` : "–"} label="repos entre séries" size={22} />
            </Panel>
          </View>
          <T w="b" accessibilityRole="header" className="mb-item mt-group text-[22px] leading-[28px]">Journal</T>
        </View>
      }
      renderItem={({ item }) => {
        const day = fromDayKey(item.date);
        return (
          <View className="flex-row items-start gap-item rounded-card bg-card p-item">
            <DateTile date={day.getDate()} weekday={weekdayShort(day.getDay())} />
            <View className="flex-1">
              <View className="flex-row items-center gap-inline">
                {item.kind === "decompression" ? <Icon sf="arrow.up.arrow.down" md="swap_vert" size={16} color={c.primary} /> : <Icon sf="leaf" md="eco" size={16} color={c.primary} />}
                <Eyebrow className="text-primary">{item.kind === "decompression" ? "Décompression" : "Récupération"}</Eyebrow>
              </View>
              <T w="b">{item.activity}</T>
              <T className="text-[15px] leading-[20px] text-muted-foreground">{`${item.durationMin} min · courbatures ${item.soreness}/5 · énergie ${item.energy}/5`}</T>
              {item.note ? <T className="mt-inline text-[15px] leading-[20px]">{item.note}</T> : null}
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={`Supprimer ${item.activity}`} onPress={() => drop(item)} className="h-[48px] w-[48px] items-center justify-center rounded-full active:bg-muted">
              <Icon sf="xmark" md="close" size={20} color={c.mutedForeground} />
            </Pressable>
          </View>
        );
      }}
    />
  );
}
