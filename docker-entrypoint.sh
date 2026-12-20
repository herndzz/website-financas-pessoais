#!/bin/sh
set -e

echo "[entrypoint] Aplicando migrations do PostgreSQL..."
node scripts/migrate-standalone.mjs

echo "[entrypoint] Iniciando servidor Next.js em modo produção..."
exec node server.js
