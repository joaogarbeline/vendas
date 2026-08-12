#!/bin/sh
set -e

mkdir -p /app/data

echo "[entrypoint] aplicando migrations..."
npx prisma migrate deploy

echo "[entrypoint] garantindo usuário admin..."
npx prisma db seed

echo "[entrypoint] iniciando servidor..."
exec npm run start -- -p "${PORT:-3000}"
