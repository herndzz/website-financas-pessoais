import path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

async function runMigrations() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL não definida para executar as migrations.");
  }

  const pool = new Pool({ connectionString: databaseUrl });
  const db = drizzle(pool);

  try {
    console.info("Executando migrations SQL em PostgreSQL...");
    await migrate(db, {
      migrationsFolder: path.resolve(process.cwd(), "drizzle"),
    });
    console.info("Migrations concluídas com sucesso.");
  } finally {
    await pool.end();
  }
}

runMigrations().catch((err) => {
  console.error("Falha ao executar migrations:", err);
  process.exit(1);
});
