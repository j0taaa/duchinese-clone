FROM node:22-bookworm-slim
LABEL org.opencontainers.image.source="https://github.com/j0taaa/duchinese-clone"

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

# The postinstall hook runs `prisma generate`, so the schema and config must be
# present before installing dependencies.
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci

COPY . .

RUN npm run build

EXPOSE 3000

# Wait for Postgres, apply migrations, seed starter stories, then start Next.js.
CMD ["sh", "-c", "until node -e \"const { Client } = require('pg'); const client = new Client({ connectionString: process.env.DATABASE_URL }); client.connect().then(() => client.end()).catch(() => process.exit(1));\"; do sleep 1; done && npx prisma migrate deploy && npm run db:seed && npm run start"]
