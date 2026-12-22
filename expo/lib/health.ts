// Heart rate from Health Connect (Android): whatever watch or band app writes there, read for the time of a session.
import { TurboModuleRegistry } from "react-native";
import type * as HealthConnectModule from "react-native-health-connect";

import type { HeartSample } from "./engine/heart";

export const HealthConnect: typeof HealthConnectModule | null = TurboModuleRegistry?.get("HealthConnect") ? require("react-native-health-connect") : null;

/** "unavailable": not in this build. "missing": Health Connect is not on the phone or needs an update. */
export type HealthState = "unavailable" | "missing" | "denied" | "granted";

const HEART = { accessType: "read", recordType: "HeartRate" } as const;
let initialized = false;

async function ready(): Promise<boolean> {
  if (!HealthConnect) return false;
  if ((await HealthConnect.getSdkStatus()) !== HealthConnect.SdkAvailabilityStatus.SDK_AVAILABLE) return false;
  initialized ||= await HealthConnect.initialize();
  return initialized;
}

const granted = (list: { accessType?: string; recordType?: string }[]) => list.some((p) => p.accessType === "read" && p.recordType === "HeartRate");

export async function healthState(): Promise<HealthState> {
  if (!HealthConnect) return "unavailable";
  try {
    if (!(await ready())) return "missing";
    return granted(await HealthConnect.getGrantedPermissions()) ? "granted" : "denied";
  } catch {
    return "missing";
  }
}

/** Opens Health Connect's own permission screen. */
export async function askHeart(): Promise<HealthState> {
  if (!HealthConnect) return "unavailable";
  try {
    if (!(await ready())) return "missing";
    return granted(await HealthConnect.requestPermission([HEART])) ? "granted" : "denied";
  } catch {
    return "denied";
  }
}

export function openHealth() {
  try {
    HealthConnect?.openHealthConnectSettings();
  } catch {
    // Health Connect is not installed: nothing to open.
  }
}

/** Every heart rate sample between two moments; empty when access is missing or nothing was recorded. */
export async function readHeart(startISO: string, endISO: string): Promise<HeartSample[]> {
  if (!HealthConnect || (await healthState()) !== "granted") return [];
  const out: HeartSample[] = [];
  let pageToken: string | undefined;
  do {
    const page = await HealthConnect.readRecords("HeartRate", { timeRangeFilter: { operator: "between", startTime: startISO, endTime: endISO }, pageToken });
    for (const record of page.records) for (const s of record.samples) out.push({ at: new Date(s.time).getTime(), bpm: s.beatsPerMinute });
    pageToken = page.pageToken || undefined;
  } while (pageToken);
  return out;
}
