import type { Driver } from "./types";

/** Le navigateur n'a pas la base SQLite du téléphone. */
export async function openSqliteDriver(): Promise<Driver | null> {
  return null;
}
