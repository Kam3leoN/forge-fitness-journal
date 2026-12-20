import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
// Featness : Material 3 Expressive, surfaces tonales vertes, le jaune pour les records ; tout bouge comme une barre qu'on repose.
export const palette = {
  light: {
    background: "#f5faf0",
    foreground: "#171d16",
    card: "#e9efe3",
    cardForeground: "#171d16",
    primary: "#23692f",
    primaryForeground: "#ffffff",
    secondary: "#bdefb4",
    secondaryForeground: "#002206",
    muted: "#dee5d8",
    mutedForeground: "#404a3e",
    accent: "#f7df6b",
    accentForeground: "#231b00",
    destructive: "#ba1a1a",
    destructiveForeground: "#ffffff",
    border: "#d3dacd",
    input: "#e3e9dd",
  },
  dark: {
    background: "#0f150e",
    foreground: "#dee5d8",
    card: "#1b211a",
    cardForeground: "#dee5d8",
    primary: "#a2d99a",
    primaryForeground: "#00390f",
    secondary: "#0b5219",
    secondaryForeground: "#bdefb4",
    muted: "#252c24",
    mutedForeground: "#bfc9ba",
    accent: "#e9c83f",
    accentForeground: "#231b00",
    destructive: "#ffb4ab",
    destructiveForeground: "#690005",
    border: "#353d33",
    input: "#252c24",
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
