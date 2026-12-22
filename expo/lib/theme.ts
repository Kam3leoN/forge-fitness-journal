import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme, vars } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

import { useData } from "./db/store";
import type { Setting } from "./db/types";
import { readPrefs } from "./engine/prefs";
import { buildPalette, channels, type Palette, type ThemeSpec, TOKENS } from "./engine/scheme";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

export type ColorScheme = "light" | "dark";
export type ThemeColors = Palette;

// The colors come from Material Color Utilities (2025 spec) and the user's theme options; global.css holds the default ones.
const palettes = new Map<string, Record<ColorScheme, Palette>>();

export function palettesFor(spec: ThemeSpec): Record<ColorScheme, Palette> {
  const key = `${spec.seed}|${spec.variant}|${spec.contrast}`;
  let found = palettes.get(key);
  if (!found) {
    found = { light: buildPalette(spec, false), dark: buildPalette(spec, true) };
    palettes.set(key, found);
  }
  return found;
}

const specs = new WeakMap<Setting[], ThemeSpec>();

function specOf(settings: Setting[]): ThemeSpec {
  let spec = specs.get(settings);
  if (!spec) {
    const prefs = readPrefs(settings, "");
    spec = { seed: prefs.themeSeed, variant: prefs.themeVariant, contrast: prefs.themeContrast };
    specs.set(settings, spec);
  }
  return spec;
}

/** The theme the user chose: source color, variant and contrast. */
export function useThemeSpec(): ThemeSpec {
  return specOf(useData().settings);
}

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palettesFor(useThemeSpec())[useAppColorScheme()];
}

const cssName = (token: string) => `--${token.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;

/** The palette as the CSS variables the color utilities read. */
export function cssVariables(colors: Palette): Record<string, string> {
  return Object.fromEntries(TOKENS.map((token) => [cssName(token), channels(colors[token])]));
}

/** Style for the app's root view: every `bg-*` and `text-*` utility below it takes the chosen theme. */
export function useThemeVars() {
  return vars(cssVariables(useThemeColors()));
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

export function useNavigationTheme(): Theme {
  const colors = useThemeColors();
  const base = useAppColorScheme() === "dark" ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: { primary: colors.primary, background: colors.background, card: colors.card, text: colors.foreground, border: colors.border, notification: colors.destructive },
  };
}
