// The Material 3 navigation bar: four destinations, each an icon in a pill over its name,
// and a fifth "More" item that opens a sheet with the things to note and the other sections.
import { router } from "expo-router";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import type { AndroidSymbol, SFSymbol } from "expo-symbols";
import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Eyebrow, Icon, NavRow, T } from "@/components/m3";
import { tick } from "@/lib/haptics";
import { t } from "@/lib/i18n";
import { actions, sections, tabs } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";
import { useToastClearance } from "@/lib/toast-clearance";
import { cn } from "@/lib/utils";

const BAR_HEIGHT = 72;

/** Bottom space a tab screen's scroll content needs to clear the navigation bar. */
export function useTabBarClearance(): number {
  return BAR_HEIGHT + useSafeAreaInsets().bottom;
}

function Item({ label, sf, md, selected, role, expanded, onPress }: { label: string; sf: SFSymbol; md: AndroidSymbol; selected: boolean; role: "tab" | "button"; expanded?: boolean; onPress: () => void }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={role === "tab" ? { selected } : { expanded }}
      onPress={() => {
        tick();
        onPress();
      }}
      className="min-h-[56px] flex-1 items-center justify-center gap-[4px] active:opacity-70"
    >
      <View className={cn("h-[32px] w-[64px] items-center justify-center rounded-full", selected && "bg-secondary")}>
        <Icon sf={sf} md={md} size={24} color={selected ? c.secondaryForeground : c.mutedForeground} />
      </View>
      <T w={selected ? "b" : "m"} numberOfLines={1} className={cn("text-[12px] leading-[16px]", selected ? "text-foreground" : "text-muted-foreground")}>{label}</T>
    </Pressable>
  );
}

export function NavBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [more, setMore] = useState(false);
  useToastClearance(BAR_HEIGHT);
  const current = state.routes[state.index]?.name;
  const go = (href: (typeof actions)[number]["href"]) => {
    setMore(false);
    router.push(href);
  };

  return (
    <>
      <View accessibilityRole="tablist" className="flex-row items-center border-t-hairline border-border bg-card px-stack" style={{ minHeight: BAR_HEIGHT + insets.bottom, paddingBottom: insets.bottom }}>
        {tabs.map((tab) => {
          const route = state.routes.find((r) => r.name === tab.name);
          if (!route) return null;
          const focused = current === tab.name;
          return (
            <Item
              key={tab.name}
              role="tab"
              label={t(tab.title)}
              sf={focused ? tab.sf.selected : tab.sf.default}
              md={tab.md}
              selected={focused}
              onPress={() => {
                const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              }}
            />
          );
        })}
        <Item role="button" label={t("tab.more")} sf="ellipsis" md="more_horiz" selected={more} expanded={more} onPress={() => setMore(true)} />
      </View>

      <Modal visible={more} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => setMore(false)}>
        <View className="flex-1 justify-end">
          <Pressable accessibilityRole="button" accessibilityLabel={t("more.close")} onPress={() => setMore(false)} style={StyleSheet.absoluteFill} className="bg-black/40" />
          <View className="max-h-[86%] rounded-t-hero bg-background" accessibilityViewIsModal>
            <View className="items-center pb-stack pt-item">
              <View className="h-[4px] w-[32px] rounded-full bg-muted-foreground/40" />
            </View>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 16 }}>
              <T w="x" accessibilityRole="header" className="text-[28px] leading-[34px]" style={{ letterSpacing: -0.5 }}>{t("more.title")}</T>
              <Eyebrow className="mb-stack mt-inset">{t("more.note")}</Eyebrow>
              <View className="flex-row gap-stack">
                {actions.map((action) => (
                  <Pressable
                    key={action.key}
                    accessibilityRole="button"
                    accessibilityLabel={t(action.title)}
                    onPress={() => {
                      tick();
                      go(action.href);
                    }}
                    className="min-h-[72px] flex-1 items-center justify-center gap-[4px] rounded-[22px] bg-secondary px-inline active:opacity-80"
                  >
                    <ActionIcon sf={action.sf} md={action.md} />
                    <T w="m" numberOfLines={1} className="text-[12px] leading-[16px] text-secondary-foreground">{t(action.label)}</T>
                  </Pressable>
                ))}
              </View>
              <Eyebrow className="mb-stack mt-group">{t("more.sections")}</Eyebrow>
              <View className="gap-stack">
                {sections.map((section) => (
                  <NavRow key={section.key} icon={{ sf: section.sf, md: section.md }} label={t(section.title)} detail={t(section.detail)} onPress={() => go(section.href)} />
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

function ActionIcon({ sf, md }: { sf: SFSymbol; md: AndroidSymbol }) {
  const c = useThemeColors();
  return <Icon sf={sf} md={md} size={24} color={c.secondaryForeground} />;
}
