import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      "postgresql://financas:financas_dev_local@localhost:5432/financas_pessoais",
  },
  strict: true,
  verbose: true,
});
