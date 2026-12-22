import type { AndroidSymbol, SFSymbol } from "expo-symbols";

import type { TabAction } from "@/components/tab-action-shared";

import type { Key } from "./i18n";

export const tabs: { name: string; title: Key; sf: { default: SFSymbol; selected: SFSymbol }; md: AndroidSymbol; web: AndroidSymbol }[] = [
  { name: "index", title: "tab.sessions", sf: { default: "dumbbell", selected: "dumbbell.fill" }, md: "fitness_center", web: "fitness_center" },
  { name: "progres", title: "tab.progress", sf: { default: "chart.line.uptrend.xyaxis", selected: "chart.line.uptrend.xyaxis" }, md: "trending_up", web: "trending_up" },
  { name: "corps", title: "tab.body", sf: { default: "ruler", selected: "ruler.fill" }, md: "straighten", web: "straighten" },
  { name: "recup", title: "tab.recovery", sf: { default: "moon.zzz", selected: "moon.zzz.fill" }, md: "bedtime", web: "bedtime" },
];

type Link = Omit<TabAction, "title" | "web"> & { key: string; title: Key; md: AndroidSymbol };

/** The first group of the More sheet: the things one notes most often. */
export const actions: (Link & { label: Key })[] = [
  { key: "session", title: "nav.newSession", label: "fab.session", sf: "play.fill", md: "play_arrow", href: "/session/new" },
  { key: "routines", title: "nav.routines", label: "fab.routines", sf: "list.bullet.clipboard", md: "assignment", href: "/routines" },
  { key: "body", title: "nav.body", label: "fab.body", sf: "ruler", md: "straighten", href: "/body" },
  { key: "sleep", title: "sleep.add", label: "fab.sleep", sf: "bed.double", md: "hotel", href: "/sleep" },
  { key: "recovery", title: "rec.note", label: "fab.recovery", sf: "leaf", md: "eco", href: "/recovery" },
];

/** The second group of the More sheet: every other section of the app. */
export const sections: (Link & { detail: Key })[] = [
  { key: "programs", title: "nav.programs", detail: "more.programs", sf: "calendar", md: "calendar_month", href: "/programs" },
  { key: "routines", title: "nav.routines", detail: "more.routines", sf: "list.bullet.clipboard", md: "assignment", href: "/routines" },
  { key: "health", title: "nav.health", detail: "more.health", sf: "heart", md: "favorite", href: "/health" },
  { key: "bmi", title: "nav.bmi", detail: "more.bmi", sf: "figure", md: "accessibility_new", href: "/bmi" },
  { key: "onerm", title: "nav.onerm", detail: "more.onerm", sf: "function", md: "calculate", href: "/onerm" },
  { key: "ai", title: "nav.ai", detail: "more.ai", sf: "sparkles", md: "auto_awesome", href: "/ai" },
  { key: "theme", title: "nav.theme", detail: "more.theme", sf: "paintpalette", md: "palette", href: "/theme" },
  { key: "settings", title: "nav.settings", detail: "more.settings", sf: "gearshape", md: "settings", href: "/settings" },
];
