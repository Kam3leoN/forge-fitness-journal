// The local lock: a code kept as a salted hash in the phone's key store, and the phone's fingerprint or face.
import { requireOptionalNativeModule } from "expo";
import type * as LocalAuthModule from "expo-local-authentication";
import { useSyncExternalStore } from "react";

import { newId, remove, setSetting } from "./db/store";
import { codeHash } from "./engine/sha256";
import { secureDelete, secureGet, secureSet } from "./secure";

const LocalAuth: typeof LocalAuthModule | null = requireOptionalNativeModule("ExpoLocalAuthentication") ? require("expo-local-authentication") : null;

const HASH = "featness.lock.hash";
const SALT = "featness.lock.salt";

// The app starts locked; it only shows when the lock option is on.
let locked = true;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const useLocked = () => useSyncExternalStore(subscribe, () => locked, () => locked);
export function lockNow() {
  if (!locked) {
    locked = true;
    emit();
  }
}
export function unlock() {
  if (locked) {
    locked = false;
    emit();
  }
}

export const validCode = (code: string) => /^\d{4,8}$/.test(code);

export async function setCode(code: string) {
  const salt = newId("salt");
  await secureSet(SALT, salt, true);
  await secureSet(HASH, codeHash(code, salt), true);
  unlock();
  setSetting("lock", "1");
}

export async function hasCode(): Promise<boolean> {
  return Boolean(await secureGet(HASH, true));
}

export async function checkCode(code: string): Promise<boolean> {
  const [hash, salt] = await Promise.all([secureGet(HASH, true), secureGet(SALT, true)]);
  return Boolean(hash && salt) && codeHash(code, salt ?? "") === hash;
}

export async function removeLock() {
  await secureDelete(HASH, true);
  await secureDelete(SALT, true);
  for (const id of ["lock", "lockBio", "lockBoth"]) remove("settings", id);
  unlock();
}

export const biometricInstalled = LocalAuth !== null;

/** True when the phone has a fingerprint or a face set up. */
export async function biometricReady(): Promise<boolean> {
  if (!LocalAuth) return false;
  try {
    return (await LocalAuth.hasHardwareAsync()) && (await LocalAuth.isEnrolledAsync());
  } catch {
    return false;
  }
}

export async function askBiometric(prompt: string, cancel: string): Promise<boolean> {
  if (!LocalAuth) return false;
  try {
    return (await LocalAuth.authenticateAsync({ promptMessage: prompt, cancelLabel: cancel, disableDeviceFallback: true })).success;
  } catch {
    return false;
  }
}
