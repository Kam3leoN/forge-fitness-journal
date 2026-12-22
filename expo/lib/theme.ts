import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
// Featness : Material 3 Expressive, surfaces tonales bleu violine (la teinte de Trainable), le violet clair pour les records et le repos.
export const palette = {
  light: {
    background: "#fbf8ff",
    foreground: "#1a1b21",
    card: "#efedf7",
    cardForeground: "#1a1b21",
    primary: "#3b55d0",
    primaryForeground: "#ffffff",
    secondary: "#dde1ff",
    secondaryForeground: "#0a1a6b",
    muted: "#e3e1ec",
    mutedForeground: "#45464f",
    accent: "#e9ddff",
    accentForeground: "#2a0f6e",
    destructive: "#ba1a1a",
    destructiveForeground: "#ffffff",
    border: "#d5d3df",
    input: "#e9e7f1",
  },
  dark: {
    background: "#121318",
    foreground: "#e3e1e9",
    card: "#1e1f26",
    cardForeground: "#e3e1e9",
    primary: "#b9c3ff",
    primaryForeground: "#04218f",
    secondary: "#2a3d9c",
    secondaryForeground: "#dde1ff",
    muted: "#292a31",
    mutedForeground: "#c6c5d0",
    accent: "#cfbcff",
    accentForeground: "#2f1670",
    destructive: "#ffb4ab",
    destructiveForeground: "#690005",
    border: "#3b3c46",
    input: "#292a31",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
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

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
