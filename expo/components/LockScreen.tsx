import { useCallback, useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, Pill, T } from "@/components/m3";
import { eraseEverything } from "@/lib/db/store";
import { impact, success, tick } from "@/lib/haptics";
import { t } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { askBiometric, biometricReady, checkCode, hasCode, removeLock, unlock } from "@/lib/lock";
import { usePrefs } from "@/lib/prefs";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
const MAX_TRIES = 5;
const WAIT_SEC = 30;

/** What stands between the phone's holder and the data: the code, the fingerprint, or both. */
export function LockScreen() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const prefs = usePrefs();
  const [code, setCode] = useState("");
  const [wrong, setWrong] = useState(false);
  const [tries, setTries] = useState(0);
  const [waitUntil, setWaitUntil] = useState(0);
  const [left, setLeft] = useState(0);
  const [bio, setBio] = useState(false);
  // "code" first; "bio" once the code is right and both are required.
  const [stage, setStage] = useState<"code" | "bio">("code");
  const [forgot, setForgot] = useState(false);

  const fingerprint = useCallback(async () => {
    if (await askBiometric(t("lock.bioPrompt"), t("common.cancel"))) {
      success();
      unlock();
    }
  }, []);

  useEffect(() => {
    void (async () => {
      // The option is on but the code is gone (data moved from another phone): nothing to check against.
      if (!(await hasCode())) return void removeLock();
      const ready = await biometricReady();
      setBio(ready);
      if (ready && prefs.lockBio && !prefs.lockBoth) void fingerprint();
    })();
    // Runs once, when the lock appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!waitUntil) return;
    const timer = setInterval(() => {
      const remaining = Math.ceil((waitUntil - Date.now()) / 1000);
      setLeft(Math.max(0, remaining));
      if (remaining <= 0) {
        setWaitUntil(0);
        setTries(0);
      }
    }, 500);
    return () => clearInterval(timer);
  }, [waitUntil]);

  const blocked = waitUntil > 0;

  const submit = async () => {
    if (blocked || code.length < 4) return;
    if (await checkCode(code)) {
      setWrong(false);
      setCode("");
      if (prefs.lockBoth && bio) {
        setStage("bio");
        void fingerprint();
      } else {
        success();
        unlock();
      }
      return;
    }
    impact();
    setCode("");
    setWrong(true);
    const next = tries + 1;
    setTries(next);
    if (next >= MAX_TRIES) {
      setLeft(WAIT_SEC);
      setWaitUntil(Date.now() + WAIT_SEC * 1000);
    }
  };

  const press = (digit: string) => {
    if (blocked || code.length >= 8) return;
    tick();
    setWrong(false);
    setCode(code + digit);
  };

  const key = (label: string, onPress: () => void, a11y: string, content?: React.ReactNode) => (
    <Pressable
      key={a11y}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      disabled={blocked}
      onPress={onPress}
      className={cn("h-[68px] w-[68px] items-center justify-center rounded-full bg-card active:bg-secondary", blocked && "opacity-40")}
    >
      {content ?? <T w="b" className="text-[28px] leading-[34px]">{label}</T>}
    </Pressable>
  );

  if (forgot) {
    return (
      <View className="flex-1 bg-background" style={{ paddingTop: insets.top + space.pause, paddingBottom: insets.bottom + space.inset, paddingHorizontal: space.margin }}>
        <View style={readable} className="flex-1">
          <T w="x" accessibilityRole="header" className="text-[34px] leading-[40px]" style={{ letterSpacing: -0.5 }}>{t("lock.forgot")}</T>
          <T className="mt-item text-muted-foreground">{t("lock.forgotText")}</T>
          <View className="flex-1" />
          <View className="gap-stack">
            <Pill size="lg" label={t("lock.keep")} onPress={() => setForgot(false)} />
            <Pill
              variant="danger"
              label={t("lock.eraseConfirm")}
              onPress={() => {
                void removeLock().then(() => eraseEverything());
              }}
            />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 items-center bg-background" style={{ paddingTop: insets.top + space.pause, paddingBottom: insets.bottom + space.inset, paddingHorizontal: space.margin }}>
      <View className="h-[64px] w-[64px] items-center justify-center rounded-full bg-secondary">
        <Icon sf="lock" md="lock" size={28} color={c.secondaryForeground} />
      </View>
      <T w="x" accessibilityRole="header" className="mt-inset text-center text-[28px] leading-[34px]" style={{ letterSpacing: -0.5 }}>{t("lock.title")}</T>
      <T accessibilityLiveRegion="polite" className={cn("mt-inline text-center", wrong || blocked ? "text-destructive" : "text-muted-foreground")}>
        {blocked ? t("lock.wait", { s: left }) : stage === "bio" ? t("lock.bioStep") : wrong ? t("lock.wrong") : t("lock.enter")}
      </T>

      {stage === "bio" ? (
        <View className="flex-1 items-center justify-center">
          <Pill size="lg" label={t("lock.useBio")} icon={{ sf: "touchid", md: "fingerprint" }} onPress={() => void fingerprint()} />
        </View>
      ) : (
        <>
          <View className="mt-group h-[20px] flex-row items-center gap-item" accessibilityLabel={`${t("lock.code")}: ${code.length}`}>
            {Array.from({ length: Math.max(4, code.length) }, (_, i) => (
              <View key={i} className={cn("h-[14px] w-[14px] rounded-full", i < code.length ? "bg-primary" : "bg-muted")} />
            ))}
          </View>
          <View className="flex-1" />
          <View className="gap-item">
            {[0, 1, 2].map((row) => (
              <View key={row} className="flex-row gap-margin">
                {KEYS.slice(row * 3, row * 3 + 3).map((d) => key(d, () => press(d), t("lock.digit", { n: d })))}
              </View>
            ))}
            <View className="flex-row gap-margin">
              {key("", () => setCode(code.slice(0, -1)), t("lock.backspace"), <Icon sf="delete.left" md="backspace" size={26} />)}
              {key("0", () => press("0"), t("lock.digit", { n: 0 }))}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("lock.unlock")}
                accessibilityState={{ disabled: blocked || code.length < 4 }}
                disabled={blocked || code.length < 4}
                onPress={() => void submit()}
                className={cn("h-[68px] w-[68px] items-center justify-center rounded-full bg-primary active:opacity-80", (blocked || code.length < 4) && "opacity-40")}
              >
                <Icon sf="checkmark" md="check" size={28} color={c.primaryForeground} />
              </Pressable>
            </View>
          </View>
          <View className="mt-inset min-h-[52px] flex-row items-center gap-stack">
            {bio && prefs.lockBio && !prefs.lockBoth ? <Pill variant="tonal" label={t("lock.useBio")} icon={{ sf: "touchid", md: "fingerprint" }} onPress={() => void fingerprint()} /> : null}
            <Pill variant="text" label={t("lock.forgot")} onPress={() => setForgot(true)} />
          </View>
        </>
      )}
    </View>
  );
}
