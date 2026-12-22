import Svg, { Path } from "react-native-svg";

import { useThemeColors } from "@/lib/theme";

import { LOGO_PATH, LOGO_VIEWBOX } from "./logo-path";

/** The Featness mark in the theme's primary color, or the one given. */
export function Logo({ size = 88, color, label }: { size?: number; color?: string; label?: string }) {
  const c = useThemeColors();
  return (
    <Svg width={size} height={size} viewBox={LOGO_VIEWBOX} accessibilityRole={label ? "image" : undefined} accessibilityLabel={label}>
      <Path d={LOGO_PATH} fill={color ?? c.primary} />
    </Svg>
  );
}
