// The phone's encrypted key store. Quick view has none: a secret lives in memory there, unless it may be kept as a hash.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { requireOptionalNativeModule } from "expo";
import type * as SecureStoreModule from "expo-secure-store";

const SecureStore: typeof SecureStoreModule | null = requireOptionalNativeModule("ExpoSecureStore") ? require("expo-secure-store") : null;

export const secureAvailable = SecureStore !== null;
const memory = new Map<string, string>();

/** `hashed`: the value is not the secret itself, so Quick view may keep it in its own storage. */
export async function secureSet(key: string, value: string, hashed = false) {
  if (SecureStore) await SecureStore.setItemAsync(key, value);
  else if (hashed) await AsyncStorage.setItem(key, value);
  else memory.set(key, value);
}

export async function secureGet(key: string, hashed = false): Promise<string | null> {
  if (SecureStore) return SecureStore.getItemAsync(key);
  return hashed ? AsyncStorage.getItem(key) : (memory.get(key) ?? null);
}

export async function secureDelete(key: string, hashed = false) {
  if (SecureStore) await SecureStore.deleteItemAsync(key);
  else if (hashed) await AsyncStorage.removeItem(key);
  else memory.delete(key);
}
