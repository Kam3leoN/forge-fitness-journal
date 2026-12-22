import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { readable } from "./layout";
import { space } from "./theme";

/** Marges d'un écran d'onglet : le contenu finit au-dessus de la barre de navigation. */
export function useTabContent() {
  const insets = useSafeAreaInsets();
  return {
    ...readable,
    paddingHorizontal: space.margin,
    paddingTop: Platform.OS === "ios" ? space.stack : insets.top + space.inset,
    paddingBottom: space.group,
  };
}

/** Marges d'un écran poussé, sous l'en-tête natif. */
export function usePushedContent() {
  const insets = useSafeAreaInsets();
  return { ...readable, paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: insets.bottom + space.group };
}
