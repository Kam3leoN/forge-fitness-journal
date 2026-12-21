import { Platform, View } from "react-native";

import { Icon, Pill, T } from "@/components/m3";
import { useNotificationPermission } from "@/lib/os/notifications";
import { useThemeColors } from "@/lib/theme";

/** L'autorisation de notification : ce qu'elle apporte, son état, et le bouton qui ouvre la demande d'Android. */
export function NotificationPermissionCard() {
  const c = useThemeColors();
  const { state, allowed, ask, openSettings } = useNotificationPermission();
  const installed = Platform.OS !== "web";
  return (
    <View className="rounded-hero bg-card p-margin">
      <View className="flex-row items-center gap-item">
        <View className="h-[52px] w-[52px] items-center justify-center rounded-[18px] bg-secondary">
          <Icon sf="bell" md="notifications" size={24} color={c.secondaryForeground} />
        </View>
        <View className="flex-1">
          <T w="b">Notifications</T>
          <T w="m" className={allowed ? "text-[15px] leading-[20px] text-primary" : "text-[15px] leading-[20px] text-muted-foreground"}>
            {!installed ? "Dans l'application installée" : allowed ? "Autorisées" : state === "denied" ? "Refusées" : "Pas encore demandées"}
          </T>
        </View>
      </View>
      <T className="mt-item text-[15px] leading-[20px] text-muted-foreground">
        Featness te prévient quand ton repos est terminé, même téléphone verrouillé. Rien d'autre ne t'est envoyé.
      </T>
      {installed && !allowed ? (
        state === "denied" ? (
          <Pill className="mt-inset" variant="tonal" label="Ouvrir les réglages" onPress={() => void openSettings()} />
        ) : (
          <Pill className="mt-inset" label="Autoriser" icon={{ sf: "bell", md: "notifications" }} onPress={() => void ask()} />
        )
      ) : null}
    </View>
  );
}
