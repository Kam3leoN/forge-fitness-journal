import AsyncStorage from "@react-native-async-storage/async-storage";

import { type Data, type Driver, emptyData, type TableName } from "./types";

const KEY = "featness-data-v1";

/** Vide le stockage de remplacement, une fois ses données passées dans SQLite. */
export const clearFallback = () => AsyncStorage.removeItem(KEY);

/** Stockage de remplacement quand SQLite n'existe pas (aperçu dans le navigateur). */
export function fallbackDriver(): Driver {
  let data = emptyData();
  const save = () => AsyncStorage.setItem(KEY, JSON.stringify(data));
  return {
    kind: "provisoire",
    async load() {
      const raw = await AsyncStorage.getItem(KEY);
      data = raw ? { ...emptyData(), ...(JSON.parse(raw) as Partial<Data>) } : emptyData();
      return data;
    },
    async put(table, row) {
      const rows = data[table] as { id: string }[];
      const at = rows.findIndex((r) => r.id === row.id);
      const next = at >= 0 ? rows.map((r, i) => (i === at ? row : r)) : [...rows, row];
      data = { ...data, [table]: next };
      await save();
    },
    async remove(table: TableName, id: string) {
      data = { ...data, [table]: (data[table] as { id: string }[]).filter((r) => r.id !== id) };
      await save();
    },
    async replace(next) {
      data = next;
      await save();
    },
  };
}
