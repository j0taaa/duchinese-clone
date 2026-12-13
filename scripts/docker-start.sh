#!/bin/sh
set -eu

: "${DATABASE_URL:?Set DATABASE_URL to the Postgres connection string}"

attempt=1
until node -e '
  const { Client } = require("pg");
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 1000,
  });
  client.connect().then(() => client.end()).catch(() => process.exit(1));
'; do
  if [ "$attempt" -ge 30 ]; then
    echo "Postgres did not accept a connection after $attempt attempts." >&2
    exit 1
  fi
  attempt=$((attempt + 1))
  sleep 1
done

echo "Applying migrations"
started=$(date +%s)
./node_modules/.bin/prisma migrate deploy
echo "Migrations took $(($(date +%s) - started))s"
echo "Checking starter lessons"
started=$(date +%s)
node --import tsx prisma/seed.ts
echo "Seed check took $(($(date +%s) - started))s"
exec node server.js
