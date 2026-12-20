import { useSyncExternalStore } from "react";

import { fallbackDriver } from "./fallback";
import { catalog, sampleData } from "./seed";
import { openSqliteDriver } from "./sqlite";
import { type Data, type Driver, emptyData, type Session, type TableName, TABLES } from "./types";

export interface State extends Data {
  ready: boolean;
  storage: Driver["kind"] | null;
}

let state: State = { ...emptyData(), ready: false, storage: null };
let driver: Driver | null = null;
let starting: Promise<void> | null = null;
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  for (const notify of listeners) notify();
}

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
};
const read = () => state;

export function useData(): State {
  return useSyncExternalStore(subscribe, read, read);
}

export const getData = () => state;

let counter = 0;
/** Identifiant unique sans module natif : l'instant, un compteur et un tirage. */
export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export function initStore(): Promise<void> {
  starting ??= (async () => {
    try {
      driver = (await openSqliteDriver()) ?? fallbackDriver();
    } catch {
      driver = fallbackDriver();
    }
    let data = await driver.load();
    if (data.settings.length === 0 && data.sessions.length === 0 && data.exercises.length === 0) {
      data = sampleData(new Date());
      await driver.replace(data);
    }
    set({ ...data, ready: true, storage: driver.kind });
  })();
  return starting;
}

/** Écrit une ligne : l'écran change tout de suite, la base suit. */
export function put<T extends TableName>(table: T, row: Data[T][number]) {
  const rows = state[table] as { id: string }[];
  const at = rows.findIndex((r) => r.id === row.id);
  set({ [table]: at >= 0 ? rows.map((r, i) => (i === at ? row : r)) : [...rows, row] } as Partial<State>);
  void driver?.put(table, row);
}

export function remove(table: TableName, id: string) {
  set({ [table]: (state[table] as { id: string }[]).filter((r) => r.id !== id) } as Partial<State>);
  void driver?.remove(table, id);
}

export function setting(id: string): string | undefined {
  return state.settings.find((s) => s.id === id)?.value;
}

export function setSetting(id: string, value: string) {
  put("settings", { id, value });
}

export function deleteSession(session: Session) {
  for (const s of state.sets.filter((x) => x.sessionId === session.id)) remove("sets", s.id);
  remove("sessions", session.id);
}

function pick(source: Data): Data {
  const data = emptyData() as Record<TableName, unknown[]>;
  for (const table of TABLES) data[table] = source[table];
  return data as unknown as Data;
}

export async function replaceAll(data: Data) {
  const next = { ...emptyData(), ...pick(data) };
  set(next);
  await driver?.replace(next);
}

/** Efface les exemples : il reste le catalogue d'exercices et le profil vide. */
export function clearSamples() {
  return replaceAll({ ...emptyData(), exercises: catalog() });
}

/** Tout sauf les instantanés eux-mêmes. */
export function exportable(): Omit<Data, "snapshots"> {
  const { snapshots: _snapshots, ...rest } = pick(state);
  return rest;
}

export function takeSnapshot() {
  const createdAt = new Date().toISOString();
  put("snapshots", { id: newId("snap"), createdAt, payload: JSON.stringify(exportable()) });
}

export async function restoreSnapshot(id: string) {
  const snap = state.snapshots.find((s) => s.id === id);
  if (!snap) return;
  const data = JSON.parse(snap.payload) as Omit<Data, "snapshots">;
  await replaceAll({ ...emptyData(), ...data, snapshots: state.snapshots });
}
