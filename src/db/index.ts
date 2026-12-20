import { drizzle } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool } from "pg";
import * as schema from "@/db/schema";

export type AppDatabase = PgDatabase<PgQueryResultHKT, typeof schema>;

declare global {
  var __financasPool: Pool | undefined;
  var __financasDb: AppDatabase | undefined;
}

export function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL não configurada. Copie .env.example para .env e informe a conexão PostgreSQL."
    );
  }
  return url;
}

export function getPool(): Pool {
  if (!globalThis.__financasPool) {
    globalThis.__financasPool = new Pool({
      connectionString: getDatabaseUrl(),
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
  }
  return globalThis.__financasPool;
}

export function getDb(): AppDatabase {
  if (!globalThis.__financasDb) {
    globalThis.__financasDb = drizzle(getPool(), { schema });
  }
  return globalThis.__financasDb;
}

export async function closeDb(): Promise<void> {
  if (globalThis.__financasPool) {
    await globalThis.__financasPool.end();
    globalThis.__financasPool = undefined;
    globalThis.__financasDb = undefined;
  }
}

export { schema };
