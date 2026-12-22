import type { AndroidSymbol, SFSymbol } from "expo-symbols";

import type { TabAction } from "@/components/tab-action-shared";

import type { Key } from "./i18n";

export const tabs: { name: string; title: Key; sf: { default: SFSymbol; selected: SFSymbol }; md: AndroidSymbol; web: AndroidSymbol }[] = [
  { name: "index", title: "tab.sessions", sf: { default: "dumbbell", selected: "dumbbell.fill" }, md: "fitness_center", web: "fitness_center" },
  { name: "progres", title: "tab.progress", sf: { default: "chart.line.uptrend.xyaxis", selected: "chart.line.uptrend.xyaxis" }, md: "trending_up", web: "trending_up" },
  { name: "corps", title: "tab.body", sf: { default: "ruler", selected: "ruler.fill" }, md: "straighten", web: "straighten" },
  { name: "recup", title: "tab.recovery", sf: { default: "moon.zzz", selected: "moon.zzz.fill" }, md: "bedtime", web: "bedtime" },
];

/** What the + button unfolds: the things one notes most often. */
export const actions: (Omit<TabAction, "title" | "web"> & { key: string; title: Key; label: Key; md: AndroidSymbol })[] = [
  { key: "session", title: "nav.newSession", label: "fab.session", sf: "play.fill", md: "play_arrow", href: "/session/new" },
  { key: "routines", title: "nav.routines", label: "fab.routines", sf: "list.bullet.clipboard", md: "assignment", href: "/routines" },
  { key: "body", title: "nav.body", label: "fab.body", sf: "ruler", md: "straighten", href: "/body" },
  { key: "sleep", title: "sleep.add", label: "fab.sleep", sf: "bed.double", md: "hotel", href: "/sleep" },
  { key: "recovery", title: "rec.note", label: "fab.recovery", sf: "leaf", md: "eco", href: "/recovery" },
];
