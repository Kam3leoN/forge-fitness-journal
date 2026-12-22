import { useEffect, useState } from "react";
import { View } from "react-native";

import { Field, Group, Pill, T } from "@/components/m3";
import { Toggle } from "@/components/native";
import { useToast } from "@/components/ui/Toast";
import { setSetting } from "@/lib/db/store";
import { t } from "@/lib/i18n";
import { askBiometric, biometricInstalled, biometricReady, checkCode, removeLock, setCode, validCode } from "@/lib/lock";
import { usePrefs } from "@/lib/prefs";

type Mode = null | "set" | "off" | "change";

/** The local lock: a code, the phone's fingerprint, or both one after the other. */
export function LockSettings() {
  const prefs = usePrefs();
  const toast = useToast();
  const [mode, setMode] = useState<Mode>(null);
  const [current, setCurrent] = useState("");
  const [code, setNew] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [bio, setBio] = useState(false);

  useEffect(() => {
    void biometricReady().then(setBio);
  }, []);

  const reset = (next: Mode) => {
    setMode(next);
    setCurrent("");
    setNew("");
    setAgain("");
    setError("");
  };

  const confirmCurrent = async () => {
    if (!(await checkCode(current))) return setError(t("lock.wrong"));
    if (mode === "off") {
      await removeLock();
      toast.show({ message: t("lock.removed") });
      reset(null);
    } else reset("set");
  };

  const save = async () => {
    if (!validCode(code)) return setError(t("lock.short"));
    if (code !== again) {
      setAgain("");
      return setError(t("lock.mismatch"));
    }
    await setCode(code);
    toast.show({ message: t("lock.set") });
    reset(null);
  };

  const digits = { keyboardType: "number-pad", secureTextEntry: true, maxLength: 8, autoComplete: "off" } as const;
  const bioDetail = !biometricInstalled ? t("lock.bioInstalled") : bio ? undefined : t("lock.bioMissing");

  return (
    <View className="gap-stack">
      <Group>
        <Toggle label={t("lock.toggle")} detail={t("lock.toggleDetail")} value={prefs.lock || mode === "set"} onChange={(on) => reset(on ? "set" : prefs.lock ? "off" : null)} />
        {prefs.lock ? (
          <>
            <Toggle
              label={t("lock.bio")}
              detail={bioDetail ?? t("lock.bioDetail")}
              disabled={!bio}
              value={prefs.lockBio && bio}
              onChange={async (on) => {
                if (on && !(await askBiometric(t("lock.bioPrompt"), t("common.cancel")))) return;
                setSetting("lockBio", on ? "1" : "0");
              }}
            />
            <Toggle
              label={t("lock.both")}
              detail={bioDetail ?? t("lock.bothDetail")}
              disabled={!bio}
              value={prefs.lockBoth && bio}
              onChange={async (on) => {
                if (on && !(await askBiometric(t("lock.bioPrompt"), t("common.cancel")))) return;
                setSetting("lockBoth", on ? "1" : "0");
              }}
            />
          </>
        ) : null}
      </Group>

      {mode === "off" || mode === "change" ? (
        <View className="gap-stack">
          <Field label={t("lock.codeFor")} value={current} onChangeText={(v) => { setCurrent(v); setError(""); }} {...digits} />
          {error ? <T accessibilityLiveRegion="polite" className="text-[15px] text-destructive">{error}</T> : null}
          <View className="flex-row gap-stack">
            <Pill className="flex-1" label={t("common.continue")} disabled={current.length < 4} onPress={() => void confirmCurrent()} />
            <Pill variant="text" label={t("common.cancel")} onPress={() => reset(null)} />
          </View>
        </View>
      ) : null}

      {mode === "set" ? (
        <View className="gap-stack">
          <View className="flex-row gap-stack">
            <Field className="flex-1" label={t("lock.new")} placeholder={t("lock.newHint")} value={code} onChangeText={(v) => { setNew(v.replace(/\D/g, "")); setError(""); }} {...digits} />
            <Field className="flex-1" label={t("lock.confirm")} value={again} onChangeText={(v) => { setAgain(v.replace(/\D/g, "")); setError(""); }} {...digits} />
          </View>
          {error ? <T accessibilityLiveRegion="polite" className="text-[15px] text-destructive">{error}</T> : null}
          <View className="flex-row gap-stack">
            <Pill className="flex-1" label={t("common.save")} disabled={code.length < 4 || again.length < 4} onPress={() => void save()} />
            <Pill variant="text" label={t("common.cancel")} onPress={() => reset(null)} />
          </View>
        </View>
      ) : null}

      {prefs.lock && mode === null ? <Pill className="self-start" variant="tonal" label={t("lock.change")} onPress={() => reset("change")} /> : null}
    </View>
  );
}
