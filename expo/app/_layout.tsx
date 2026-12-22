// Gesture handler must load before navigation modules (Expo Router requirement).
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "../global.css";
import {
  GoogleSansFlex_400Regular,
  GoogleSansFlex_500Medium,
  GoogleSansFlex_600SemiBold,
  GoogleSansFlex_700Bold,
  GoogleSansFlex_800ExtraBold,
} from "@expo-google-fonts/google-sans-flex";
import { useFonts } from "expo-font";
import { Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colorScheme } from "nativewind";
import { useEffect, useLayoutEffect } from "react";
import { AppState, Platform, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { LovablePreviewErrorReporter } from "../components/lovable-preview-error-reporter";
import { isEmbeddedWeb, LovablePreviewSafeArea } from "../components/lovable-preview-safe-area";
import { LovablePreviewTextSelection } from "../components/lovable-preview-text-selection";
import { LovableSimulatorGuard } from "../components/lovable-simulator-guard";
import { platformStackOptions } from "../components/native/stackOptions";
import { LockScreen } from "../components/LockScreen";
import { Onboarding } from "../components/Onboarding";
import { OSBridge } from "../components/os/OSBridge";
import { ExpandHost } from "../components/ui/ExpandCard";
import { ReduceMotionSync, useEntranceReady } from "../lib/motion";
import { initStore, useData } from "../lib/db/store";
import { setHapticsEnabled } from "../lib/haptics";
import { importHealth } from "../lib/healthSync";
import { t } from "../lib/i18n";
import { applyLocale } from "../lib/locale";
import { lockNow, useLocked } from "../lib/lock";
import { RestNotifier } from "../lib/notify";
import { usePrefs } from "../lib/prefs";
import { cssVariables, useAppColorScheme, useNavigationTheme, useThemeColors, useThemeVars } from "../lib/theme";
import { ToastHost, useToast } from "../components/ui/Toast";

// Only Quick view has a document; the phone's type check has no DOM types.
declare const document: {
  documentElement: { classList: { toggle(token: string, force?: boolean): void }; style: { setProperty(name: string, value: string): void } };
};

// A screen opened directly by a reload gets the home screen under it, so back works.
// Resolved from existing routes: an anchor naming a missing route throws on launch.
const homeRoutes =
  __DEV__ && isEmbeddedWeb
    ? require.context("./", true, /^\.\/(?:(?:\([^/]+\)\/)?index|\([^/]+\)\/_layout)\.[jt]sx?$/)
    : null;

/** Returns the route name of the app's home screen, or undefined when there is no single one. */
function findHomeRoute(routeFiles: string[]): string | undefined {
  const groups = routeFiles
    .filter((file) => /\/index\.[jt]sx?$/.test(file))
    .map((file) => /^\.\/(\([^/]+\))\//.exec(file)?.[1]);
  if (groups.includes(undefined)) return "index";
  if (groups.length !== 1) return undefined;
  // A group without its own _layout names its home route "(group)/index".
  const group = groups[0];
  // Expo Router splits an array group such as "(home,search)" into routes named per member.
  if (group?.includes(",")) return undefined;
  return routeFiles.some((file) => file.startsWith(`./${group}/_layout.`)) ? group : `${group}/index`;
}

export const unstable_settings = {
  get anchor() {
    return homeRoutes ? findHomeRoute(homeRoutes.keys()) : undefined;
  },
};

export default function RootLayout() {
  const scheme = useAppColorScheme();
  const entranceReady = useEntranceReady();
  const colors = useThemeColors();
  const themeVars = useThemeVars();
  const navigationTheme = useNavigationTheme();
  const { ready, saveFailed, settings } = useData();
  const onboarded = settings.some((s) => s.id === "onboarded");
  const toast = useToast();
  const prefs = usePrefs();
  const locked = useLocked();
  // Every screen below reads the language and units from here, so they are set before any of them draws.
  applyLocale({ lang: prefs.lang, weightUnit: prefs.weightUnit, distanceUnit: prefs.distanceUnit });
  setHapticsEnabled(prefs.haptics);

  useEffect(() => {
    if (!prefs.lock) return;
    // Leaving the app locks it: the code is asked again on the way back.
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "background") lockNow();
    });
    return () => sub.remove();
  }, [prefs.lock]);
  const [fontsLoaded, fontError] = useFonts({
    GoogleSansFlex_400Regular,
    GoogleSansFlex_500Medium,
    GoogleSansFlex_600SemiBold,
    GoogleSansFlex_700Bold,
    GoogleSansFlex_800ExtraBold,
  });

  useEffect(() => {
    void initStore();
  }, []);

  useEffect(() => {
    // Nights and weigh-ins the watch wrote since the last visit join the journal.
    if (ready && onboarded && prefs.healthSync) void importHealth(14).catch(() => undefined);
  }, [ready, onboarded, prefs.healthSync]);

  useEffect(() => {
    if (saveFailed) toast.show({ message: t("toast.saveFailed"), duration: 8000 });
  }, [saveFailed, toast]);

  useLayoutEffect(() => {
    // The appearance the user chose; "system" follows the phone.
    colorScheme.set(prefs.themeMode);
  }, [prefs.themeMode]);

  useLayoutEffect(() => {
    // NativeWind's web store follows the OS while unpinned but only toggles <html>'s `dark` class from set().
    if (Platform.OS !== "web") return;
    document.documentElement.classList.toggle("dark", scheme === "dark");
    // The page behind the app takes the theme too.
    for (const [name, value] of Object.entries(cssVariables(colors))) document.documentElement.style.setProperty(name, value);
  }, [scheme, colors]);

  // A few milliseconds on Android and web, while storage answers which screens have had their entrance.
  if (!entranceReady || !ready || (!fontsLoaded && !fontError)) return null;

  const pushed = {
    headerShown: true,
    headerShadowVisible: false,
    headerBackButtonDisplayMode: "minimal" as const,
    headerTitleStyle: { fontFamily: "GoogleSansFlex_600SemiBold", color: colors.foreground },
    headerTintColor: colors.primary,
    headerStyle: Platform.OS === "web" ? { backgroundColor: colors.background } : undefined,
    contentStyle: { backgroundColor: colors.background },
  };

  return (
    // Native gesture components need this root, and Expo Router does not provide it.
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <View style={[{ flex: 1 }, themeVars]}>
        <LovablePreviewErrorReporter>
          <LovablePreviewSafeArea>
            <LovableSimulatorGuard>
              <ThemeProvider value={navigationTheme}>
                <LovablePreviewTextSelection />
                <ReduceMotionSync />
                <OSBridge />
                <StatusBar style="auto" />
                <RestNotifier />
                {!onboarded ? (
                  <Onboarding />
                ) : prefs.lock && locked ? (
                  <LockScreen />
                ) : (
                  <ExpandHost>
                    <Stack
                      screenOptions={{
                        headerShown: false,
                        ...platformStackOptions,
                      }}
                    >
                      <Stack.Screen name="(tabs)" />
                      <Stack.Screen name="session/new" options={{ ...pushed, title: t("nav.newSession") }} />
                      <Stack.Screen name="session/[id]" options={{ ...pushed, title: t("common.session") }} />
                      <Stack.Screen name="exercise/[id]" options={{ ...pushed, title: t("common.exercise") }} />
                      <Stack.Screen name="body" options={{ ...pushed, title: t("nav.body") }} />
                      <Stack.Screen name="sleep" options={{ ...pushed, title: t("nav.sleep") }} />
                      <Stack.Screen name="recovery" options={{ ...pushed, title: t("nav.recovery") }} />
                      <Stack.Screen name="settings" options={{ ...pushed, title: t("nav.settings") }} />
                      <Stack.Screen name="ai" options={{ ...pushed, title: t("nav.ai") }} />
                      <Stack.Screen name="theme" options={{ ...pushed, title: t("nav.theme") }} />
                      <Stack.Screen name="health" options={{ ...pushed, title: t("nav.health") }} />
                      <Stack.Screen name="bmi" options={{ ...pushed, title: t("nav.bmi") }} />
                      <Stack.Screen name="routines" options={{ ...pushed, title: t("nav.routines") }} />
                      <Stack.Screen name="routine/[id]" options={{ ...pushed, title: t("nav.routine") }} />
                      <Stack.Screen name="programs" options={{ ...pushed, title: t("nav.programs") }} />
                      <Stack.Screen name="program/[id]" options={{ ...pushed, title: t("nav.program") }} />
                      <Stack.Screen name="onerm" options={{ ...pushed, title: t("nav.onerm") }} />
                      <Stack.Screen name="scan" options={{ ...pushed, title: t("nav.scan") }} />
                    </Stack>
                  </ExpandHost>
                )}
                <ToastHost />
              </ThemeProvider>
            </LovableSimulatorGuard>
          </LovablePreviewSafeArea>
        </LovablePreviewErrorReporter>
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
