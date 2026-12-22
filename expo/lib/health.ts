// Health Connect (Android): what a watch, a band or the phone itself wrote there. Mi Fitness (through Better Mi Fitness Sync),
// Samsung Health, Fitbit, Zepp and others all write to it, so Featness reads one place and talks to no account.
import { TurboModuleRegistry } from "react-native";
import type * as HealthConnectModule from "react-native-health-connect";

import type { WatchSleep, WatchWeight } from "./engine/health";
import type { HeartSample } from "./engine/heart";

export const HealthConnect: typeof HealthConnectModule | null = TurboModuleRegistry?.get("HealthConnect") ? require("react-native-health-connect") : null;

/** "unavailable": not in this build. "missing": Health Connect is not on the phone or needs an update. */
export type HealthState = "unavailable" | "missing" | "denied" | "granted";

export const HEALTH_TYPES = [
  "HeartRate", "RestingHeartRate", "HeartRateVariabilityRmssd", "OxygenSaturation", "Steps", "Distance", "ActiveCaloriesBurned", "SleepSession", "Weight",
] as const;
export type HealthType = (typeof HEALTH_TYPES)[number];

const read = (recordType: HealthType) => ({ accessType: "read", recordType }) as const;
let initialized = false;

async function ready(): Promise<boolean> {
  if (!HealthConnect) return false;
  if ((await HealthConnect.getSdkStatus()) !== HealthConnect.SdkAvailabilityStatus.SDK_AVAILABLE) return false;
  initialized ||= await HealthConnect.initialize();
  return initialized;
}

type Grant = { accessType?: string; recordType?: string };
const typesIn = (list: Grant[]) => HEALTH_TYPES.filter((type) => list.some((p) => p.accessType === "read" && p.recordType === type));

/** The kinds of data Featness may read right now. */
export async function grantedTypes(): Promise<HealthType[]> {
  try {
    if (!(await ready()) || !HealthConnect) return [];
    return typesIn(await HealthConnect.getGrantedPermissions());
  } catch {
    return [];
  }
}

/** Where heart rate access stands. */
export async function healthState(): Promise<HealthState> {
  if (!HealthConnect) return "unavailable";
  try {
    if (!(await ready())) return "missing";
    return (await grantedTypes()).includes("HeartRate") ? "granted" : "denied";
  } catch {
    return "missing";
  }
}

/** Opens Health Connect's own permission screen for the kinds asked. */
export async function askHealth(types: readonly HealthType[] = HEALTH_TYPES): Promise<HealthType[]> {
  if (!HealthConnect) return [];
  try {
    if (!(await ready())) return [];
    return typesIn(await HealthConnect.requestPermission(types.map(read)));
  } catch {
    return [];
  }
}

export async function askHeart(): Promise<HealthState> {
  if (!HealthConnect) return "unavailable";
  if (!(await ready().catch(() => false))) return "missing";
  return (await askHealth(["HeartRate"])).includes("HeartRate") ? "granted" : "denied";
}

export function openHealth() {
  try {
    HealthConnect?.openHealthConnectSettings();
  } catch {
    // Health Connect is not installed: nothing to open.
  }
}

const between = (startISO: string, endISO: string) => ({ operator: "between", startTime: startISO, endTime: endISO }) as const;

/** Every heart rate sample between two moments; empty when access is missing or nothing was recorded. */
export async function readHeart(startISO: string, endISO: string): Promise<HeartSample[]> {
  if (!HealthConnect || (await healthState()) !== "granted") return [];
  const out: HeartSample[] = [];
  let pageToken: string | undefined;
  do {
    const page = await HealthConnect.readRecords("HeartRate", { timeRangeFilter: between(startISO, endISO), pageToken });
    for (const record of page.records) for (const s of record.samples) out.push({ at: new Date(s.time).getTime(), bpm: s.beatsPerMinute });
    pageToken = page.pageToken || undefined;
  } while (pageToken);
  return out;
}

export interface DaySummary {
  steps: number | null;
  distanceKm: number | null;
  activeKcal: number | null;
  restingHr: number | null;
  hrvMs: number | null;
  spo2: number | null;
}

export const emptyDay: DaySummary = { steps: null, distanceKm: null, activeKcal: null, restingHr: null, hrvMs: null, spo2: null };

/** The figures of one day so far; a kind that is not allowed or has no data stays null. */
export async function readDay(day: Date): Promise<DaySummary> {
  const hc = HealthConnect;
  const types = await grantedTypes();
  if (!hc || types.length === 0) return emptyDay;
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  const range = between(start.toISOString(), new Date(Math.min(Date.now(), start.getTime() + 86400000)).toISOString());
  const guard = async <T>(type: HealthType, task: () => Promise<T | null>): Promise<T | null> => {
    if (!types.includes(type)) return null;
    try {
      return await task();
    } catch {
      return null;
    }
  };
  const latest = async <T extends "RestingHeartRate" | "HeartRateVariabilityRmssd" | "OxygenSaturation">(type: T) => {
    const page = await hc.readRecords(type, { timeRangeFilter: range, ascendingOrder: false, pageSize: 1 });
    return page.records[0] ?? null;
  };
  const [steps, distanceKm, activeKcal, restingHr, hrvMs, spo2] = await Promise.all([
    guard("Steps", async () => (await hc.aggregateRecord({ recordType: "Steps", timeRangeFilter: range })).COUNT_TOTAL || null),
    guard("Distance", async () => {
      const km = (await hc.aggregateRecord({ recordType: "Distance", timeRangeFilter: range })).DISTANCE.inKilometers;
      return km ? Math.round(km * 100) / 100 : null;
    }),
    guard("ActiveCaloriesBurned", async () => Math.round((await hc.aggregateRecord({ recordType: "ActiveCaloriesBurned", timeRangeFilter: range })).ACTIVE_CALORIES_TOTAL.inKilocalories) || null),
    guard("RestingHeartRate", async () => (await latest("RestingHeartRate"))?.beatsPerMinute ?? null),
    guard("HeartRateVariabilityRmssd", async () => {
      const ms = (await latest("HeartRateVariabilityRmssd"))?.heartRateVariabilityMillis;
      return ms ? Math.round(ms) : null;
    }),
    guard("OxygenSaturation", async () => {
      const percent = (await latest("OxygenSaturation"))?.percentage;
      return percent ? Math.round(percent) : null;
    }),
  ]);
  return { steps, distanceKm, activeKcal, restingHr, hrvMs, spo2 };
}

const since = (days: number) => between(new Date(Date.now() - days * 86400000).toISOString(), new Date().toISOString());

/** The sleep recorded over the last days; empty without access. */
export async function readSleeps(days: number): Promise<WatchSleep[]> {
  if (!HealthConnect || !(await grantedTypes()).includes("SleepSession")) return [];
  const page = await HealthConnect.readRecords("SleepSession", { timeRangeFilter: since(days) });
  return page.records.map((r) => ({ start: r.startTime, end: r.endTime, stages: (r.stages ?? []).map((s) => ({ start: s.startTime, end: s.endTime, stage: s.stage })) }));
}

/** The weigh-ins of the last days; empty without access. */
export async function readWeights(days: number): Promise<WatchWeight[]> {
  if (!HealthConnect || !(await grantedTypes()).includes("Weight")) return [];
  const page = await HealthConnect.readRecords("Weight", { timeRangeFilter: since(days) });
  return page.records.map((r) => ({ time: r.time, kg: r.weight.inKilograms }));
}
