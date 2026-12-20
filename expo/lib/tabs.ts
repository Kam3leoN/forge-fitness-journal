import type { AndroidSymbol, SFSymbol } from "expo-symbols";

import type { TabAction } from "@/components/tab-action-shared";

import { palette } from "./theme";

export const tabs: { name: string; title: string; sf: { default: SFSymbol; selected: SFSymbol }; md: AndroidSymbol; web: AndroidSymbol }[] = [
  { name: "index", title: "Séances", sf: { default: "dumbbell", selected: "dumbbell.fill" }, md: "fitness_center", web: "fitness_center" },
  { name: "progres", title: "Progrès", sf: { default: "chart.line.uptrend.xyaxis", selected: "chart.line.uptrend.xyaxis" }, md: "trending_up", web: "trending_up" },
  { name: "corps", title: "Corps", sf: { default: "ruler", selected: "ruler.fill" }, md: "straighten", web: "straighten" },
  { name: "recup", title: "Récup", sf: { default: "moon.zzz", selected: "moon.zzz.fill" }, md: "bedtime", web: "bedtime" },
];

export const accent = palette.light.primary;
export const accentDark = palette.dark.primary;
export const accentTint = palette.light.secondary;
export const accentTintDark = palette.dark.secondary;

export const tabAction: TabAction = { title: "Nouvelle séance", sf: "plus", md: "add", web: "add", href: "/session/new" };
