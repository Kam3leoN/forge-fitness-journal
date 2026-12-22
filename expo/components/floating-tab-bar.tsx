// The Material 3 Expressive floating toolbar: icons only, the open tab showing its name beside its icon,
// and a + button on the right that unfolds the things to note in place of the tabs.
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, LinearTransition, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, T } from "@/components/m3";
import { tick } from "@/lib/haptics";
import { t } from "@/lib/i18n";
import { useReduceMotion } from "@/lib/motion";
import { actions, tabs } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";
import { useToastClearance } from "@/lib/toast-clearance";
import { cn } from "@/lib/utils";

const BAR_HEIGHT = 64;
const BAR_GAP = 12;
const FAB = 56;
const SHADOW = "0 6px 18px #00000029";

/** Bottom space a tab screen's scroll content needs to clear the floating toolbar. */
export function useTabBarClearance(): number {
  return BAR_HEIGHT + BAR_GAP * 2 + useSafeAreaInsets().bottom;
}

export function FloatingTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const still = useReduceMotion();
  const [open, setOpen] = useState(false);
  const turn = useSharedValue(0);
  useToastClearance(BAR_HEIGHT + BAR_GAP);

  useEffect(() => {
    turn.value = still ? (open ? 1 : 0) : withTiming(open ? 1 : 0, { duration: 220 });
  }, [open, still, turn]);
  const cross = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 45}deg` }] }));
  const layout = still ? undefined : LinearTransition.duration(220);
  const current = state.routes[state.index]?.name;

  return (
    <>
      {/* Content fades into the ground under the bar, so a row never reads through it. */}
      <LinearGradient
        pointerEvents="none"
        colors={[`${c.background}00`, c.background]}
        locations={[0, 0.62]}
        style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: BAR_HEIGHT + BAR_GAP * 2 + insets.bottom + 28 }}
      />
      {open ? <Pressable accessibilityRole="button" accessibilityLabel={t("fab.close")} onPress={() => setOpen(false)} style={StyleSheet.absoluteFill} className="bg-background/70" /> : null}
      <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: BAR_GAP + insets.bottom, paddingHorizontal: 12, alignItems: "center" }}>
        <View className="max-w-full flex-row items-center gap-stack">
          {/* Reanimated's views take no className: the layout animation wraps a plain styled View. */}
          <Animated.View layout={layout} style={{ flexShrink: 1, borderRadius: BAR_HEIGHT / 2, boxShadow: SHADOW }}>
          <View
            accessibilityRole={open ? "toolbar" : "tablist"}
            className={cn("flex-row items-center gap-[2px] rounded-full p-stack", open ? "bg-secondary" : "bg-card")}
            style={{ minHeight: BAR_HEIGHT }}
          >
            {open
              ? actions.map((action) => (
                  <Animated.View key={action.key} entering={still ? undefined : FadeIn.duration(180)}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t(action.title)}
                      onPress={() => {
                        tick();
                        setOpen(false);
                        router.push(action.href);
                      }}
                      className="min-h-[48px] min-w-[52px] items-center justify-center rounded-[18px] px-inline active:bg-background/40"
                    >
                      <Icon sf={action.sf} md={action.md} size={22} color={c.secondaryForeground} />
                      <T w="m" numberOfLines={1} className="text-[11px] leading-[14px] text-secondary-foreground">{t(action.label)}</T>
                    </Pressable>
                  </Animated.View>
                ))
              : tabs.map((tab) => {
                  const route = state.routes.find((r) => r.name === tab.name);
                  if (!route) return null;
                  const focused = current === tab.name;
                  const onPress = () => {
                    tick();
                    const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                    if (!focused && !event.defaultPrevented) navigateToTab(route.key);
                  };
                  return (
                    <Animated.View key={tab.name} layout={layout} style={{ flexShrink: 1 }}>
                      <Pressable
                        accessibilityRole="tab"
                        accessibilityState={{ selected: focused }}
                        accessibilityLabel={t(tab.title)}
                        onPress={onPress}
                        className={cn("min-h-[48px] min-w-[44px] flex-row items-center justify-center gap-stack rounded-full active:opacity-70", focused && "bg-secondary px-item")}
                      >
                        <Icon sf={focused ? tab.sf.selected : tab.sf.default} md={tab.md} size={24} color={focused ? c.secondaryForeground : c.mutedForeground} />
                        {focused ? (
                          <Animated.View entering={still ? undefined : FadeIn.duration(220)} style={{ flexShrink: 1 }}>
                            <T w="sb" numberOfLines={1} className="text-[15px] leading-[20px] text-secondary-foreground">{t(tab.title)}</T>
                          </Animated.View>
                        ) : null}
                      </Pressable>
                    </Animated.View>
                  );
                })}
          </View>
          </Animated.View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={open ? t("fab.close") : t("fab.open")}
            accessibilityState={{ expanded: open }}
            onPress={() => {
              tick();
              setOpen(!open);
            }}
            className="items-center justify-center rounded-[18px] bg-primary active:opacity-85"
            style={{ width: FAB, height: FAB, boxShadow: SHADOW }}
          >
            <Animated.View style={cross}>
              <Icon sf="plus" md="add" size={28} color={c.primaryForeground} />
            </Animated.View>
          </Pressable>
        </View>
      </View>
    </>
  );
}
