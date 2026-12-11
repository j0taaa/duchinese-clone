FROM node:22-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

FROM base AS deps
# npm ci runs prisma generate, which needs the schema and config.
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

FROM deps AS startup-deps
# Install only the locked dependencies needed to migrate and seed at startup.
RUN --mount=type=cache,target=/root/.npm mkdir /startup \
    && cp package.json package-lock.json /startup/ \
    && cd /startup \
    && node -e '\
  const fs = require("node:fs"); \
  const { dependencies, devDependencies } = require("./package.json"); \
  const versions = { ...dependencies, ...devDependencies }; \
  const startup = ["prisma", "tsx", "dotenv", "pg", "@prisma/client", "@prisma/adapter-pg", "hanzi", "zod"]; \
  fs.writeFileSync("package.json", JSON.stringify({ \
    dependencies: Object.fromEntries(startup.map((name) => [name, versions[name]])), \
  }));' \
    && npm ci --omit=dev --ignore-scripts --prefer-offline --no-audit --no-fund \
    && cp -a /app/node_modules/@prisma/engines/. node_modules/@prisma/engines/

FROM deps AS build
COPY . .
RUN npm run build

FROM build AS bundle
RUN --mount=type=bind,from=startup-deps,source=/startup/node_modules,target=/startup/node_modules \
    cp -a /startup/node_modules/. .next/standalone/node_modules/ \
    && cp -r prisma prisma.config.ts tsconfig.json lib shared .next/standalone/ \
    && cp scripts/docker-start.sh .next/standalone/

FROM base AS runtime
LABEL org.opencontainers.image.source="https://github.com/j0taaa/duchinese-clone"
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0

COPY --from=bundle --chown=node:node /app/.next/standalone ./
USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s \
  CMD node -e 'fetch("http://127.0.0.1:" + process.env.PORT + "/api/health", { signal: AbortSignal.timeout(4000) }).then(res => { if (!res.ok) process.exitCode = 1; }).catch(() => { process.exitCode = 1; });'

CMD ["sh", "docker-start.sh"]
