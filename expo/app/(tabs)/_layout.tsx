import { NativeTabs } from "expo-router/native-tabs";

import { usePlatformTabsOptions } from "@/components/native";
import { tabActionTrigger } from "@/components/tab-action-trigger";
import { accent, accentDark, accentTint, accentTintDark, tabAction, tabs } from "@/lib/tabs";
import { t } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { useAppColorScheme } from "@/lib/theme";

export default function TabsLayout() {
  const platform = usePlatformTabsOptions();
  const dark = useAppColorScheme() === "dark";
  // Redraws the labels when the language changes.
  usePrefs();
  const action = tabAction(t("nav.newSession"));
  return (
    <NativeTabs {...platform} tintColor={dark ? accentDark : accent} indicatorColor={dark ? accentTintDark : accentTint} labelVisibilityMode="labeled">
      {tabs.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
          <NativeTabs.Trigger.Label>{t(tab.title)}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
      {tabActionTrigger(action)}
    </NativeTabs>
  );
}
