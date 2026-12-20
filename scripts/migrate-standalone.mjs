import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const { Pool } = pg;

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL não definida.");
  }

  const drizzleDir = path.resolve(process.cwd(), "drizzle");
  const sqlFiles = fs
    .readdirSync(drizzleDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  const pool = new Pool({ connectionString: databaseUrl });
  const client = await pool.connect();

  try {
    console.info("[migrate] Verificando tabela de controle de migrations...");
    await client.query(`
      CREATE SCHEMA IF NOT EXISTS drizzle;
      CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
        id SERIAL PRIMARY KEY,
        hash TEXT NOT NULL,
        created_at BIGINT
      );
    `);

    const appliedRes = await client.query("SELECT hash FROM drizzle.__drizzle_migrations");
    const appliedHashes = new Set(appliedRes.rows.map((r) => String(r.hash)));

    for (const file of sqlFiles) {
      const sqlContent = fs.readFileSync(path.join(drizzleDir, file), "utf-8");
      const hash = crypto.createHash("sha256").update(sqlContent).digest("hex");

      if (appliedHashes.has(hash)) {
        console.info(`[migrate] Já aplicada: ${file}`);
        continue;
      }

      const statements = sqlContent
        .split("--> statement-breakpoint")
        .map((s) => s.trim())
        .filter(Boolean);

      console.info(`[migrate] Aplicando ${file} (${statements.length} comandos)...`);
      await client.query("BEGIN");
      try {
        for (const stmt of statements) {
          await client.query(stmt);
        }
        await client.query(
          "INSERT INTO drizzle.__drizzle_migrations (hash, created_at) VALUES ($1, $2)",
          [hash, Date.now()]
        );
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      }
    }

    console.info("[migrate] Migrations SQL concluídas com sucesso.");
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("[migrate] Falha ao aplicar migrations:", err);
  process.exit(1);
});
