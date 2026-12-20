import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";

import { readable } from "./layout";
import { space } from "./theme";

/** Marges d'un écran d'onglet : la barre native réserve sa place sur iPhone, pas sur Android ni dans l'aperçu. */
export function useTabContent(fab = false) {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  return {
    ...readable,
    paddingHorizontal: space.margin,
    paddingTop: Platform.OS === "ios" ? space.stack : insets.top + space.inset,
    paddingBottom: (Platform.OS === "web" ? clearance : 0) + space.group + (fab && Platform.OS === "android" ? 72 : 0),
  };
}

/** Marges d'un écran poussé, sous l'en-tête natif. */
export function usePushedContent() {
  const insets = useSafeAreaInsets();
  return { ...readable, paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: insets.bottom + space.group };
}
