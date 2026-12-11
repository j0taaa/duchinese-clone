# HanziLane

HanziLane is a graded Chinese reader with tap-to-define words, pinyin, translations, vocabulary tracking, and AI-generated lessons.

## Run locally

Use Node.js 22 and npm.

```bash
npm ci
cp .env.example .env
openssl rand -base64 32
```

Set `BETTER_AUTH_SECRET` in `.env` to the generated value, then run `npm run dev` and open http://localhost:3000. The dev script starts an embedded Postgres server on port 55432, applies migrations, seeds starter stories, and runs Next.js on port 3000. It uses the embedded database even if `DATABASE_URL` is set in `.env`.

| Variable | Use |
| --- | --- |
| `DATABASE_URL` | Postgres connection string for Docker and standalone runs. |
| `BETTER_AUTH_SECRET` | Random secret for signing auth cookies. Keep it stable across production restarts. |
| `BETTER_AUTH_URL` | Canonical auth origin. Use `http://localhost:3000` for local development and the public HTTPS origin in production. |
| `NEXT_PUBLIC_APP_URL` | Public app origin. Set it to the same URL as `BETTER_AUTH_URL`. |
| `OPENROUTER_API_KEY` | Optional server-side OpenRouter key for generating lessons. Leave it blank to run the reader without AI generation. |
| `AI_USER_DAILY_GENERATIONS` | Generation requests per account per UTC day. Default `15`. |
| `AI_GLOBAL_DAILY_GENERATIONS` | Generation requests across all accounts per UTC day. Default `150`. |
| `AI_GENERATION_TIMEOUT_MS` | Deadline for the full AI pipeline in milliseconds. Default `120000`, maximum `300000`. |

Each story, series, episode append, or infinite-feed AI fallback uses one slot once admitted, including failed generations. Topic selection, retries, and revisions share that slot. Each account can run one generation at a time. Daily limits reset at midnight UTC. Generation endpoints accept request bodies up to 8 KiB and custom topics up to 500 characters.

## Run with Docker

```bash
docker compose up --build
```

Compose starts Postgres 16 on port 5432 and serves HanziLane at http://localhost:3000 with local development defaults.

For a production container, supply the variables above and terminate TLS at your reverse proxy. Forward requests to the container over HTTP on port 3000. Set `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` to the public HTTPS origin. The app checks for Postgres at startup, applies migrations, seeds the starter stories, and starts the standalone server. Docker checks readiness at `/api/health`, which pings Postgres.

## CI

[GitHub Actions](.github/workflows/ci.yml) uses Node.js 22 and runs `npm ci`, `npm run lint`, `npx tsc --noEmit`, and `npm run build` on pull requests and pushes to `main`. Successful runs triggered by a push to `main` publish the Docker image to GitHub Container Registry.
