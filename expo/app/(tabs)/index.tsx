import { router } from "expo-router";
import { FlatList, Pressable, View } from "react-native";

import { Figure, Icon, IconBtn, Pill, SectionTitle, T } from "@/components/m3";
import { LiveTime, useNow } from "@/components/native";
import { TabActionFab } from "@/components/tab-action";
import { useToast } from "@/components/ui/Toast";
import { clearSamples, getData, replaceAll, useData } from "@/lib/db/store";
import type { Session } from "@/lib/db/types";
import { suggestNextSession } from "@/lib/engine/time";
import { clock, dayLabel, num, weekdayLong, weekdayShort } from "@/lib/format";
import { useTabContent } from "@/lib/screen";
import { sessionStats, weekTonnage } from "@/lib/stats";
import { tabAction } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";

export default function SessionsScreen() {
  const data = useData();
  const content = useTabContent(true);
  const now = useNow("minute");
  const toast = useToast();
  const c = useThemeColors();

  const open = data.sessions.find((s) => !s.endedAt);
  const done = data.sessions.filter((s) => s.endedAt).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const next = suggestNextSession(done.map((s) => new Date(s.startedAt)), now);
  const week = weekTonnage(data, now);
  const weekMax = Math.max(1, ...week.map((d) => d.kg));
  const weekTotal = week.reduce((n, d) => n + d.kg, 0);
  const isSample = data.settings.some((s) => s.id === "sample");

  const names = (session: Session) => {
    const ids = [...new Set(data.sets.filter((s) => s.sessionId === session.id).map((s) => s.exerciseId))];
    return ids.map((id) => data.exercises.find((e) => e.id === id)?.name ?? "Exercice").join(", ");
  };

  const clear = () => {
    const { ready: _r, storage: _s, ...before } = getData();
    void clearSamples();
    toast.show({ message: "Exemples effacés", action: { label: "Annuler", onPress: () => void replaceAll(before) } });
  };

  const header = (
    <View>
      <View className="min-h-[48px] flex-row items-center justify-between">
        <T w="m" className="flex-1 text-[15px] text-muted-foreground">
          {`${weekdayLong(now.getDay())} ${now.getDate()}`}
        </T>
        <IconBtn sf="gearshape" md="settings" label="Données et profil" onPress={() => router.push("/settings")} />
      </View>

      {open ? (
        <View className="mt-stack rounded-hero bg-secondary p-margin">
          <T w="m" className="text-[15px] text-secondary-foreground">Séance en cours</T>
          <View className="mt-stack flex-row items-end justify-between">
            <View className="flex-1">
              <View className="flex-row items-baseline gap-inline">
                <T w="x" className="text-[56px] leading-[66px] text-secondary-foreground" style={{ letterSpacing: -1.5, fontVariant: ["tabular-nums"] }}>
                  {num(sessionStats(data, open, now).tonnageKg)}
                </T>
                <T w="sb" className="text-[17px] text-secondary-foreground">kg</T>
              </View>
              <T className="text-[15px] text-secondary-foreground">soulevés depuis {clock(new Date(open.startedAt))}</T>
            </View>
            <LiveTime date={new Date(open.startedAt)} format="timer" size={22} weight="bold" color={c.secondaryForeground} />
          </View>
          <Pill className="mt-inset" size="lg" label="Reprendre" icon={{ sf: "play", md: "play_arrow" }} onPress={() => router.push(`/session/${open.id}`)} />
        </View>
      ) : (
        <View className="mt-stack">
          <T w="m" className="text-[15px] text-muted-foreground">{next ? "Ton créneau habituel" : "Première séance"}</T>
          <T w="x" className="text-[44px] leading-[52px]" style={{ letterSpacing: -1 }}>
            {next ? `${dayLabel(next, now)} ${clock(next)}` : "Quand tu veux"}
          </T>
          <Pill className="mt-inset" size="lg" label="Commencer une séance" icon={{ sf: "plus", md: "add" }} onPress={() => router.push("/session/new")} />
        </View>
      )}

      <View className="mt-group flex-row items-end gap-inset">
        <Figure className="flex-1" value={num(weekTotal)} unit="kg" label="soulevés sur 7 jours" size={34} />
        <View className="h-[72px] flex-1 flex-row items-end gap-inline" accessibilityLabel={`Tonnage par jour sur sept jours, ${num(weekTotal)} kilos au total`}>
          {week.map((d) => (
            <View key={d.day.getTime()} className="flex-1 items-center gap-inline">
              <View className={d.kg > 0 ? "w-full rounded-full bg-primary" : "w-full rounded-full bg-muted"} style={{ height: d.kg > 0 ? 8 + (d.kg / weekMax) * 44 : 8 }} />
              <T className="text-[11px] leading-[14px] text-muted-foreground">{weekdayShort(d.day.getDay()).slice(0, 1).toUpperCase()}</T>
            </View>
          ))}
        </View>
      </View>

      <SectionTitle>Dernières séances</SectionTitle>
    </View>
  );

  return (
    <View className="flex-1 bg-background">
      <FlatList
        data={done}
        keyExtractor={(s) => s.id}
        contentContainerStyle={content}
        contentInsetAdjustmentBehavior="automatic"
        ListHeaderComponent={header}
        ItemSeparatorComponent={() => <View className="h-stack" />}
        ListEmptyComponent={
          <T className="text-muted-foreground">Tes séances terminées s'affichent ici, avec leur tonnage.</T>
        }
        ListFooterComponent={
          isSample ? (
            <View className="mt-group flex-row items-center justify-between gap-item">
              <T className="flex-1 text-[15px] text-muted-foreground">Données d'exemple</T>
              <Pill variant="text" label="Effacer" onPress={clear} />
            </View>
          ) : undefined
        }
        renderItem={({ item }) => {
          const stats = sessionStats(data, item, now);
          const start = new Date(item.startedAt);
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/session/${item.id}`)}
              className="min-h-[72px] flex-row items-center gap-item rounded-card bg-card px-inset py-item active:opacity-80"
            >
              <View className="h-[48px] w-[48px] items-center justify-center rounded-full bg-secondary">
                <T w="b" className="text-[17px] text-secondary-foreground">{String(start.getDate())}</T>
              </View>
              <View className="flex-1">
                <T w="sb">{dayLabel(start, now)}</T>
                <T numberOfLines={1} className="text-[15px] leading-[20px] text-muted-foreground">{`${clock(start)} · ${names(item)}`}</T>
              </View>
              <View className="items-end">
                <T w="b" style={{ fontVariant: ["tabular-nums"] }}>{num(stats.tonnageKg)} kg</T>
                <T className="text-[13px] leading-[18px] text-muted-foreground">{num(stats.density)} kg/min</T>
              </View>
              <Icon sf="chevron.right" md="chevron_right" size={18} color={c.mutedForeground} />
            </Pressable>
          );
        }}
      />
      <TabActionFab action={tabAction} />
    </View>
  );
}
