import { router } from "expo-router";
import { FlatList, Pressable, View } from "react-native";

import { Logo } from "@/components/Logo";
import { DateTile, Eyebrow, Icon, IconBtn, NavRow, Panel, Pill, T } from "@/components/m3";
import { Countdown, LiveTime, useNow } from "@/components/native";
import { useToast } from "@/components/ui/Toast";
import { dayKey } from "@/lib/db/seed";
import { clearSamples, getData, remove, replaceAll, setSetting, useData } from "@/lib/db/store";
import type { Data } from "@/lib/db/types";
import { suggestNextSession } from "@/lib/engine/time";
import { bigWeight, clock, dayLabel, minutesLabel, monthLabel, weekdayLong, weekdayShort, weight, wNum, wUnit } from "@/lib/format";
import { t, tn } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { logCardioDay, programText, skipDay, startDay, today } from "@/lib/programs";
import { stopRest, useRestTimer } from "@/lib/restTimer";
import { useTabContent } from "@/lib/screen";
import { type HistoryItem, historyItems, sessionOrder, sessionStats, weekSessions, weekTonnage } from "@/lib/stats";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

export default function SessionsScreen() {
  const data = useData();
  const content = useTabContent();
  const now = useNow("minute");
  const toast = useToast();
  const c = useThemeColors();
  const rest = useRestTimer();
  const prefs = usePrefs();

  const open = data.sessions.find((s) => !s.endedAt);
  const items = historyItems(data, now);
  const done = data.sessions.filter((s) => s.endedAt);
  const next = suggestNextSession(done.map((s) => new Date(s.startedAt)), now);
  const week = weekTonnage(data, now, prefs.firstWeekday);
  const weekMax = Math.max(1, ...week.map((d) => d.kg));
  const weekTotal = week.reduce((n, d) => n + d.kg, 0);
  const weekCount = weekSessions(data, now, prefs.firstWeekday);
  const goalReached = weekCount >= prefs.weeklyGoal;
  const isSample = data.settings.some((s) => s.id === "sample");
  const plan = today(data, prefs.program, prefs.programAt);

  const planCard = () => {
    if (!plan) return null;
    const cardio = plan.day.cardio;
    const done = () => {
      const id = logCardioDay(plan, dayKey(new Date()));
      toast.show({
        message: t("home.planNoted"),
        action: {
          label: t("common.undo"),
          onPress: () => {
            remove("recovery", id);
            setSetting("programAt", String(plan.position));
          },
        },
      });
    };
    return (
      <Panel tone="tonal">
        <Eyebrow className="text-secondary-foreground">{t("home.planDay", { n: plan.position + 1, total: plan.program.days.length })}</Eyebrow>
        <T w="x" className="mt-inline text-[34px] leading-[40px] text-secondary-foreground" style={{ letterSpacing: -0.5 }}>{programText(plan.day.name)}</T>
        <T numberOfLines={3} className="mt-inline text-[15px] leading-[20px] text-secondary-foreground">
          {cardio ? `${cardio.minutes} min · ${programText(cardio.note)}` : plan.names.join(" · ")}
        </T>
        <T w="m" numberOfLines={1} className="mt-stack text-[13px] leading-[18px] text-secondary-foreground">{programText(plan.program.name)}</T>
        {cardio ? (
          <Pill className="mt-inset" size="lg" label={t("home.planDone")} icon={{ sf: "checkmark", md: "check" }} onPress={done} />
        ) : (
          <Pill className="mt-inset" size="lg" label={t("common.start")} icon={{ sf: "play", md: "play_arrow" }} onPress={() => router.push(`/session/${startDay(plan)}`)} />
        )}
        <View className="mt-stack flex-row gap-stack">
          <Pill className="flex-1 px-2" variant="text" label={t("home.planSkip")} onPress={() => skipDay(plan)} />
          <Pill className="flex-1 px-2" variant="text" label={t("home.freeSession")} onPress={() => router.push("/session/new")} />
        </View>
      </Panel>
    );
  };

  const clear = () => {
    const { ready: _r, storage: _s, saveFailed: _f, ...before } = getData();
    void clearSamples();
    toast.show({ message: t("home.samplesCleared"), action: { label: t("common.undo"), onPress: () => void replaceAll(before as Data) } });
  };

  const live = () => {
    if (!open) return null;
    const stats = sessionStats(data, open, now);
    const added = (data.settings.find((s) => s.id === `draft:${open.id}`)?.value ?? "").split(",").filter(Boolean);
    const order = sessionOrder(stats.sets, added);
    const lastId = stats.sets[stats.sets.length - 1]?.exerciseId ?? order[0];
    const current = data.exercises.find((e) => e.id === lastId);
    const position = Math.max(0, order.indexOf(lastId ?? ""));
    const resting = rest && new Date(rest.to).getTime() > now.getTime() - 60000;
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={t("home.resume")} onPress={() => router.push(`/session/${open.id}`)} className="active:opacity-90">
        <Panel tone="primary">
          <View className="flex-row items-start gap-item">
            <View className="flex-1">
              <View className="flex-row items-center gap-stack">
                <View className="h-[8px] w-[8px] rounded-full bg-primary-foreground" />
                <Eyebrow className="text-primary-foreground">{t("home.live")}</Eyebrow>
                <LiveTime date={new Date(open.startedAt)} format="timer" size={13} weight="bold" color={c.primaryForeground} />
              </View>
              <T w="x" numberOfLines={2} className="mt-inline text-[28px] leading-[34px] text-primary-foreground">{current?.name ?? t("common.session")}</T>
            </View>
            <View className="h-[56px] w-[56px] items-center justify-center rounded-full bg-primary-foreground">
              <Icon sf="play" md="play_arrow" size={28} color={c.primary} />
            </View>
          </View>
          <View className="mt-inset rounded-card bg-primary-foreground/15 p-inset">
            {resting && rest ? (
              <View className="flex-row items-baseline gap-stack">
                <Countdown to={new Date(rest.to)} size={34} weight="heavy" color={c.primaryForeground} onEnd={stopRest} />
                <Eyebrow className="text-primary-foreground">{t("home.rest")}</Eyebrow>
              </View>
            ) : (
              <View className="flex-row items-baseline gap-inline">
                <T w="x" className="text-[34px] leading-[40px] text-primary-foreground" style={{ fontVariant: ["tabular-nums"], letterSpacing: -0.5 }}>{wNum(stats.tonnageKg)}</T>
                <T w="sb" className="text-primary-foreground">{t("home.lifted", { unit: wUnit() })}</T>
              </View>
            )}
          </View>
          {order.length > 0 ? (
            <View className="mt-inset flex-row gap-inline">
              {order.map((id, i) => (
                <View key={id} className={cn("h-[6px] flex-1 rounded-full", i <= position ? "bg-primary-foreground" : "bg-primary-foreground/30")} />
              ))}
            </View>
          ) : null}
          <View className="mt-stack flex-row justify-between">
            <T w="sb" className="text-[15px] text-primary-foreground">{order.length ? t("home.exerciseOf", { n: position + 1, total: order.length }) : t("home.noExercise")}</T>
            <T w="sb" className="text-[15px] text-primary-foreground">{tn("sets", stats.sets.length)}</T>
          </View>
        </Panel>
      </Pressable>
    );
  };

  const header = (
    <View>
      <View className="mb-inset min-h-[56px] flex-row items-center justify-between">
        <Logo size={44} />
        <View className="ml-stack flex-1">
          <T w="x" className="text-[28px] leading-[34px] text-primary" style={{ letterSpacing: -0.5 }}>Featness</T>
          <T className="text-[15px] leading-[20px] text-muted-foreground">{`${prefs.name ? `${t("home.hello", { name: prefs.name })} · ` : ""}${weekdayLong(now.getDay())} ${now.getDate()}`}</T>
        </View>
        <View className="flex-row gap-stack">
          {prefs.ai ? <IconBtn sf="camera" md="photo_camera" tone="tonal" label={t("home.scan")} onPress={() => router.push("/scan")} /> : null}
          <IconBtn sf="gearshape" md="settings" label={t("nav.settings")} onPress={() => router.push("/settings")} />
        </View>
      </View>

      {open ? (
        live()
      ) : plan ? (
        planCard()
      ) : (
        <Panel tone="tonal">
          <Eyebrow className="text-secondary-foreground">{next ? t("home.usualSlot") : t("home.firstSession")}</Eyebrow>
          <T w="x" className="mt-inline text-[34px] leading-[40px] text-secondary-foreground" style={{ letterSpacing: -0.5 }}>
            {next ? `${dayLabel(next, now)} ${clock(next)}` : t("home.whenever")}
          </T>
          <Pill className="mt-inset" size="lg" label={t("common.start")} icon={{ sf: "play", md: "play_arrow" }} onPress={() => router.push("/session/new")} />
        </Panel>
      )}
      {!plan ? <NavRow className="mt-item" icon={{ sf: "calendar", md: "calendar_month" }} label={t("home.pickProgram")} detail={t("home.pickProgramDetail")} onPress={() => router.push("/programs")} /> : null}

      <Panel className="mt-item">
        <Eyebrow>{t("home.thisWeek")}</Eyebrow>
        <View className="mt-inline flex-row items-end gap-inset">
          <View className="flex-1">
            <View className="flex-row items-baseline gap-inline">
              <T w="x" className="text-[34px] leading-[40px]" style={{ fontVariant: ["tabular-nums"], letterSpacing: -0.5 }}>{wNum(weekTotal)}</T>
              <T w="m" className="text-[15px] text-muted-foreground">{wUnit()}</T>
            </View>
            <T w="sb" className="text-[15px] leading-[20px] text-primary">{goalReached ? t("home.goalReached") : t("home.goal", { done: weekCount, goal: prefs.weeklyGoal })}</T>
          </View>
          <View className="h-[64px] flex-1 flex-row items-end gap-inline" accessibilityLabel={t("home.weekA11y", { total: weight(weekTotal) })}>
            {week.map((d) => (
              <View key={d.day.getTime()} className="flex-1 items-center gap-inline">
                <View className={d.kg > 0 ? "w-full rounded-full bg-primary" : "w-full rounded-full bg-muted"} style={{ height: d.kg > 0 ? 8 + (d.kg / weekMax) * 36 : 8 }} />
                <T className="text-[11px] leading-[14px] text-muted-foreground">{weekdayShort(d.day.getDay()).slice(0, 1).toUpperCase()}</T>
              </View>
            ))}
          </View>
        </View>
      </Panel>
    </View>
  );

  const row = (item: HistoryItem) => {
    if (item.type === "month") {
      return (
        <View className="mb-stack mt-group flex-row items-baseline justify-between">
          <T w="b" accessibilityRole="header" className="text-[22px] leading-[28px] capitalize">{monthLabel(item.date)}</T>
          <T w="m" className="text-[15px] text-muted-foreground">{`${tn("sessions", item.count)} · ${bigWeight(item.kg)}`}</T>
        </View>
      );
    }
    const start = new Date(item.session.startedAt);
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("home.sessionA11y", { day: dayLabel(start, now), weight: bigWeight(item.kg) })}
        onPress={() => router.push(`/session/${item.session.id}`)}
        className="mb-stack min-h-[84px] flex-row items-center gap-item rounded-card bg-card p-item active:opacity-80"
      >
        <DateTile date={start.getDate()} weekday={weekdayShort(start.getDay())} />
        <View className="flex-1">
          <T w="b" numberOfLines={1}>{item.muscles.length ? item.muscles.join(" · ") : t("common.session")}</T>
          <T className="text-[15px] leading-[20px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
            {t("home.line", { duration: minutesLabel(item.minutes), sets: tn("sets", item.setCount), weight: bigWeight(item.kg) })}
          </T>
          <T numberOfLines={1} className="text-[15px] leading-[20px] text-muted-foreground">{item.names.join(", ")}</T>
        </View>
        <Icon sf="chevron.right" md="chevron_right" size={18} color={c.mutedForeground} />
      </Pressable>
    );
  };

  return (
    <View className="flex-1 bg-background">
      <FlatList
        data={items}
        keyExtractor={(i) => i.key}
        contentContainerStyle={content}
        contentInsetAdjustmentBehavior="automatic"
        ListHeaderComponent={header}
        ListEmptyComponent={<T className="mt-group text-muted-foreground">{t("home.empty")}</T>}
        ListFooterComponent={
          isSample ? (
            <View className="mt-group flex-row items-center justify-between gap-item">
              <T className="flex-1 text-[15px] text-muted-foreground">{t("home.samples")}</T>
              <Pill variant="text" label={t("home.clear")} onPress={clear} />
            </View>
          ) : undefined
        }
        renderItem={({ item }) => row(item)}
      />
    </View>
  );
}
