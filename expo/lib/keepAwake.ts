import { requireOptionalNativeModule } from "expo";
import type * as KeepAwakeModule from "expo-keep-awake";
import { useEffect } from "react";
import { Platform } from "react-native";

const Awake: typeof KeepAwakeModule | null = Platform.OS === "web" || requireOptionalNativeModule("ExpoKeepAwake") ? require("expo-keep-awake") : null;

/** Keeps the screen on while `on` is true and the screen that asks is shown. */
export function useScreenOn(on: boolean) {
  useEffect(() => {
    if (!on || !Awake) return;
    Awake.activateKeepAwakeAsync("session").catch(() => {});
    return () => {
      Awake.deactivateKeepAwake("session").catch(() => {});
    };
  }, [on]);
}
