import { requireOptionalNativeModule } from "expo";

import { type Data, type Driver, emptyData, SCHEMA, type TableName, TABLES } from "./types";

type Db = {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: (string | number | null)[]): Promise<unknown>;
  getAllAsync<T>(sql: string): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
};

const q = (name: string) => `"${name}"`;

function insertSql(table: TableName): string {
  const cols = Object.keys(SCHEMA[table]);
  return `INSERT OR REPLACE INTO ${q(table)} (${cols.map(q).join(",")}) VALUES (${cols.map(() => "?").join(",")})`;
}

function values(table: TableName, row: object): (string | number | null)[] {
  const r = row as Record<string, string | number | null | undefined>;
  return Object.keys(SCHEMA[table]).map((c) => r[c] ?? null);
}

/** Ouvre la base SQLite du téléphone, ou null si le module natif n'est pas encore dans l'application installée. */
export async function openSqliteDriver(): Promise<Driver | null> {
  if (!requireOptionalNativeModule("ExpoSQLite")) return null;
  const SQLite = require("expo-sqlite") as { openDatabaseAsync(name: string): Promise<Db> };
  const db = await SQLite.openDatabaseAsync("featness.db");
  await db.execAsync("PRAGMA journal_mode = WAL;");
  for (const table of TABLES) {
    const cols = Object.entries(SCHEMA[table])
      .map(([name, type]) => (name === "id" ? `${q(name)} TEXT PRIMARY KEY NOT NULL` : `${q(name)} ${type}`))
      .join(", ");
    await db.execAsync(`CREATE TABLE IF NOT EXISTS ${q(table)} (${cols});`);
    // Une colonne ajoutée par une version plus récente rejoint la table existante.
    const present = new Set((await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${q(table)})`)).map((c) => c.name));
    for (const [name, type] of Object.entries(SCHEMA[table])) {
      if (!present.has(name)) await db.execAsync(`ALTER TABLE ${q(table)} ADD COLUMN ${q(name)} ${type};`);
    }
  }
  await db.execAsync(
    'CREATE INDEX IF NOT EXISTS sets_session ON "sets" ("sessionId"); CREATE INDEX IF NOT EXISTS sets_exercise ON "sets" ("exerciseId");',
  );
  return {
    kind: "sqlite",
    async load() {
      const data = emptyData() as Record<TableName, unknown[]>;
      for (const table of TABLES) data[table] = await db.getAllAsync(`SELECT * FROM ${q(table)}`);
      return data as unknown as Data;
    },
    async put(table, row) {
      await db.runAsync(insertSql(table), values(table, row));
    },
    async remove(table, id) {
      await db.runAsync(`DELETE FROM ${q(table)} WHERE "id" = ?`, [id]);
    },
    async replace(data) {
      await db.withTransactionAsync(async () => {
        for (const table of TABLES) {
          await db.execAsync(`DELETE FROM ${q(table)};`);
          const sql = insertSql(table);
          for (const row of data[table]) await db.runAsync(sql, values(table, row));
        }
      });
    },
  };
}
