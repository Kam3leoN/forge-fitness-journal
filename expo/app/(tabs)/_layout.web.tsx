import { Tabs } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";

import { FloatingTabBar } from "@/components/floating-tab-bar";
import { TAB_ACTION_ROUTE } from "@/components/tab-action-shared";
import { accent, accentDark, tabAction, tabs } from "@/lib/tabs";
import { t } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { useAppColorScheme } from "@/lib/theme";

export default function TabsLayout() {
  const dark = useAppColorScheme() === "dark";
  // Redraws the labels when the language changes.
  usePrefs();
  const action = tabAction(t("nav.newSession"));
  return (
    <Tabs
      screenOptions={{ headerShown: false, tabBarActiveTintColor: dark ? accentDark : accent }}
      tabBar={(props) => <FloatingTabBar {...props} action={action} />}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.title),
            tabBarIcon: ({ color, size }) => <SymbolView name={{ web: tab.web }} tintColor={color} size={size} />,
          }}
        />
      ))}
      <Tabs.Screen name={TAB_ACTION_ROUTE} options={{ href: null }} />
    </Tabs>
  );
}
