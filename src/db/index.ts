import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { type BetterSQLite3Database, drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { getConfig } from "@/core/config";
import * as schema from "./schema";

export type Db = BetterSQLite3Database<typeof schema>;

/** Opens the database and brings it up to date. */
export function openDb(file: string): Db {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("busy_timeout = 5000");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  return db;
}

// Next.js can load this module more than once, so the connection lives on globalThis.
const store = globalThis as typeof globalThis & { chlilaufeDb?: Db };

export function getDb(): Db {
  return (store.chlilaufeDb ??= openDb(getConfig().databasePath));
}
