import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { Pool } from "pg";
import type { AppDatabase } from "@/db";
import * as schema from "@/db/schema";

export interface TestDbContext {
  db: AppDatabase;
  cleanup: () => Promise<void>;
}

function loadMigrationStatements(): string[] {
  const drizzleDir = path.resolve(process.cwd(), "drizzle");
  const sqlFiles = fs
    .readdirSync(drizzleDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  const statements: string[] = [];
  for (const file of sqlFiles) {
    const content = fs.readFileSync(path.join(drizzleDir, file), "utf-8");
    const parts = content
      .split("--> statement-breakpoint")
      .map((s) => s.trim())
      .filter(Boolean);
    statements.push(...parts);
  }
  return statements;
}

/**
 * Cria um banco PostgreSQL isolado com as migrations reais do Drizzle aplicadas:
 * - Se `TEST_DATABASE_URL` estiver definida (ex.: PostgreSQL 16 no GitHub Actions CI), conecta ao servidor real.
 * - Caso contrário, usa PGlite (PostgreSQL real em memória) para execução local sem dependências externas.
 */
export async function createTestDb(): Promise<TestDbContext> {
  const statements = loadMigrationStatements();

  if (process.env.TEST_DATABASE_URL) {
    const pool = new Pool({ connectionString: process.env.TEST_DATABASE_URL });
    const client = await pool.connect();
    try {
      await client.query("DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;");
      for (const stmt of statements) {
        await client.query(stmt);
      }
    } finally {
      client.release();
    }

    const db = drizzlePg(pool, { schema }) as AppDatabase;
    return {
      db,
      cleanup: async () => {
        await pool.end();
      },
    };
  }

  const pglite = new PGlite();
  for (const stmt of statements) {
    await pglite.exec(stmt);
  }

  const db = drizzlePglite(pglite, { schema }) as unknown as AppDatabase;
  return {
    db,
    cleanup: async () => {
      await pglite.close();
    },
  };
}
