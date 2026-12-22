import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";

import { readable } from "./layout";
import { space } from "./theme";

/** Marges d'un écran d'onglet : la barre flottante passe au-dessus du contenu, qui lui laisse sa place en bas. */
export function useTabContent() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  return {
    ...readable,
    paddingHorizontal: space.margin,
    paddingTop: Platform.OS === "ios" ? space.stack : insets.top + space.inset,
    paddingBottom: clearance + space.group,
  };
}

/** Marges d'un écran poussé, sous l'en-tête natif. */
export function usePushedContent() {
  const insets = useSafeAreaInsets();
  return { ...readable, paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: insets.bottom + space.group };
}
