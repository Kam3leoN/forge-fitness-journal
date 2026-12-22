import { Tabs } from "expo-router/js-tabs";

import { FloatingTabBar } from "@/components/floating-tab-bar";
import { t } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { tabs } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";

export default function TabsLayout() {
  const colors = useThemeColors();
  // Redraws the labels when the language changes.
  usePrefs();
  return (
    <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }} tabBar={(props) => <FloatingTabBar {...props} />}>
      {tabs.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: t(tab.title) }} />
      ))}
    </Tabs>
  );
}
