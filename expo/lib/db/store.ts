import { useSyncExternalStore } from "react";

import { clearFallback, fallbackDriver } from "./fallback";
import { readPrefs } from "../engine/prefs";
import { deviceLocale } from "../locale";
import { catalog, relabel, sampleData } from "./seed";
import { openSqliteDriver } from "./sqlite";
import { type Data, type Driver, emptyData, type Session, type TableName, TABLES } from "./types";

export interface State extends Data {
  ready: boolean;
  storage: Driver["kind"] | null;
  /** Une écriture dans la base a échoué : ce qui est à l'écran n'est pas entièrement enregistré. */
  saveFailed: boolean;
}

let state: State = { ...emptyData(), ready: false, storage: null, saveFailed: false };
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

/** The language in use: the chosen one, otherwise the phone's. */
const currentLang = () => readPrefs(state.settings, deviceLocale()).lang;

const isEmpty = (d: Data) => d.settings.length === 0 && d.sessions.length === 0 && d.exercises.length === 0;

export function initStore(): Promise<void> {
  starting ??= (async () => {
    let sqlite: Driver | null = null;
    try {
      sqlite = await openSqliteDriver();
    } catch (error) {
      console.warn("[featness] SQLite indisponible", error);
    }
    driver = sqlite ?? fallbackDriver();
    let data = await driver.load();
    if (sqlite && isEmpty(data)) {
      // Des données notées avant l'arrivée de SQLite dans l'application installée passent dans la base.
      const earlier = await fallbackDriver().load().catch(() => emptyData());
      if (!isEmpty(earlier)) {
        data = earlier;
        await sqlite.replace(data);
        await clearFallback();
      }
    }
    if (isEmpty(data)) {
      data = sampleData(new Date(), currentLang());
      await driver.replace(data);
    }
    set({ ...data, ready: true, storage: driver.kind });
  })();
  return starting;
}

// Les écritures partent une par une, dans l'ordre : une restauration complète ne croise jamais une série en cours d'écriture.
let chain: Promise<void> = Promise.resolve();
function write(task: (d: Driver) => Promise<void>): Promise<void> {
  chain = chain.then(async () => {
    if (!driver) return;
    try {
      await task(driver);
      if (state.saveFailed) set({ saveFailed: false });
    } catch (error) {
      console.warn("[featness] écriture refusée", error);
      set({ saveFailed: true });
    }
  });
  return chain;
}

/** Se termine quand tout ce qui a été noté est dans la base. */
export const flush = () => chain;

/** Écrit une ligne : l'écran change tout de suite, la base suit. */
export function put<T extends TableName>(table: T, row: Data[T][number]) {
  const rows = state[table] as { id: string }[];
  const at = rows.findIndex((r) => r.id === row.id);
  set({ [table]: at >= 0 ? rows.map((r, i) => (i === at ? row : r)) : [...rows, row] } as Partial<State>);
  void write((d) => d.put(table, row));
}

export function remove(table: TableName, id: string) {
  set({ [table]: (state[table] as { id: string }[]).filter((r) => r.id !== id) } as Partial<State>);
  void write((d) => d.remove(table, id));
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
  for (const table of TABLES) data[table] = source[table] ?? [];
  return data as unknown as Data;
}

export async function replaceAll(data: Data) {
  const next = { ...emptyData(), ...pick(data) };
  set(next);
  await write((d) => d.replace(next));
}

/** Efface les exemples : il reste le catalogue d'exercices, le profil et les instantanés. */
export function clearSamples() {
  const settings = state.settings.filter((s) => s.id !== "sample" && s.id !== "rest" && !s.id.startsWith("draft:"));
  return replaceAll({ ...emptyData(), exercises: catalog(currentLang()), settings, snapshots: state.snapshots });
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
  // The lock belongs to the phone as it is now: an older copy never turns it off or on.
  const isLock = (s: { id: string }) => s.id.startsWith("lock");
  const settings = [...(data.settings ?? []).filter((s) => !isLock(s)), ...state.settings.filter(isLock)];
  await replaceAll({ ...emptyData(), ...data, settings, snapshots: state.snapshots });
}

/** Changes the language; catalog exercises still under their original name follow it. */
export function setLanguage(lang: "auto" | "en" | "fr") {
  const before = currentLang();
  setSetting("lang", lang);
  const after = currentLang();
  if (before !== after) for (const e of relabel(state.exercises, before, after)) put("exercises", e);
}

/** Back to a phone that has never opened the app: every table emptied. */
export function eraseEverything() {
  return replaceAll(sampleData(new Date(), readPrefs([], deviceLocale()).lang));
}
