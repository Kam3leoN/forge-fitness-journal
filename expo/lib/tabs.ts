import type { AndroidSymbol, SFSymbol } from "expo-symbols";

import type { TabAction } from "@/components/tab-action-shared";

import type { Key } from "./i18n";
import { palette } from "./theme";

export const tabs: { name: string; title: Key; sf: { default: SFSymbol; selected: SFSymbol }; md: AndroidSymbol; web: AndroidSymbol }[] = [
  { name: "index", title: "tab.sessions", sf: { default: "dumbbell", selected: "dumbbell.fill" }, md: "fitness_center", web: "fitness_center" },
  { name: "progres", title: "tab.progress", sf: { default: "chart.line.uptrend.xyaxis", selected: "chart.line.uptrend.xyaxis" }, md: "trending_up", web: "trending_up" },
  { name: "corps", title: "tab.body", sf: { default: "ruler", selected: "ruler.fill" }, md: "straighten", web: "straighten" },
  { name: "recup", title: "tab.recovery", sf: { default: "moon.zzz", selected: "moon.zzz.fill" }, md: "bedtime", web: "bedtime" },
];

export const accent = palette.light.primary;
export const accentDark = palette.dark.primary;
export const accentTint = palette.light.secondary;
export const accentTintDark = palette.dark.secondary;

export const tabAction = (title: string): TabAction => ({ title, sf: "plus", md: "add", web: "add", href: "/session/new" });
