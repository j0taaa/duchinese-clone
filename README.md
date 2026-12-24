# HanziLane

HanziLane is a graded Chinese reader with tap-to-define words, pinyin, translations, vocabulary tracking, and optional AI-generated lessons. The eighteen starter lessons cover HSK 1–6. [Mobile setup](mobile-app/README.md) covers the Expo client.

The web and Expo apps open on a story at the last selected HSK level (HSK 1 by default). Swipe up for another story or a short guided conversation, sideways for the next section, or tap the title for the full reader. Search and filters are available under Library at `/library`. The original `/infinite` entry point still works.

The feed prefers unread community publications and also includes standalone starter episodes and public series openers. It rotates through a finite catalog, with the least recent story returning once the available choices run out. The web client remembers the level and last public story per level in device cookies. Only the active story counts toward progress. Scrolling never generates content or spends credits.

The reader saves the last visible section for signed-in readers. Marking a lesson complete updates the library and Infinite feed. Save words with their sentence and pronunciation for spaced review. Listening uses available device voices. Download a public lesson from the web reader to keep a standalone HTML copy with definitions. This file remains on the device after sign-out. Keep it private if you share a device.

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
| `AI_USER_DAILY_GENERATIONS` | Free requests per account per UTC day. Default `5`. |
| `AI_GLOBAL_DAILY_GENERATIONS` | Free requests across accounts per UTC day. Default `150`. |
| `AI_PAID_GLOBAL_DAILY_GENERATIONS` | Shared daily limit across both paid tiers. Default `1000`. |
| `AI_GENERATION_TIMEOUT_MS` | Deadline for the AI pipeline including retries. Default `120000`, maximum `300000`. |
| `AI_COIN_BUDGET_USD` | Estimated OpenRouter spend allowed per coin. Default `0.012`. |
| `AI_MODEL_FREE`, `AI_MODEL_STANDARD`, `AI_MODEL_PREMIUM` | Optional model overrides. Paid models need configured rates in [the tier table](lib/ai-tiers.ts). |
| `JAYMONEY_API_KEY`, `JAYMONEY_WEBHOOK_SECRET` | Server-only Pix credentials. Checkout also requires configured AI generation. |
| `JAYMONEY_PROJECT`, `JAYMONEY_API_URL` | Optional overrides for `duchinese-clone` and `https://money.jaypussy.site/v1`. |

## Generation and billing

One admitted action uses one slot even if it fails. Topic selection, retries and revisions share the slot. Each account can run one generation at a time. Limits reset at midnight UTC. Generation endpoints accept bodies up to 8 KiB and topics up to 500 characters. Infinite searches existing lessons first. Generating a new private lesson requires an explicit request with `generate: true`.

Send a fresh UUID in the `Idempotency-Key` header for each generation action. Paid requests require it. Retry an ambiguous result with the same key and unchanged input to recover the original result. A newly submitted paid action can incur another debit. A lesson below the required minimum fails validation and triggers the refund path. The budget limits estimated spend using configured token rates and output caps. Provider pricing or usage differences can affect actual costs.

Configure JayMoney to deliver signed events to `/api/billing/jaymoney/webhook` on the public HTTPS origin. Verify callback delivery and generation in a sandbox before enabling purchases. The long-running Node server reconciles due payments and expired generation debits every minute. If a purchase stalls, check the original checkout, provider charge, project, mode and server logs. Restore connectivity and credentials and allow reconciliation to retry. Avoid issuing a second purchase or adjusting balances by hand. See [the recovery worker](lib/coin-recovery.ts).

## Run with Docker

Set a unique `BETTER_AUTH_SECRET` in `.env`, then run `docker compose up --build`. Development Compose binds Postgres 16 and HanziLane to loopback on ports 5432 and 3000. Its database credentials are local development defaults. It starts without external providers.

For production, terminate TLS at the reverse proxy and set both origin variables to the public HTTPS origin. The default container startup checks Postgres, deploys migrations and updates changed starter lessons. For separate migration and runtime roles, run `npx prisma migrate deploy` and `node --import tsx prisma/seed.ts` once with the migration role, then start `node server.js` with the runtime connection. Back up the database before migration. Docker checks `/api/health` for database readiness. Public starter lessons can still render during a database outage.

## Verification

[CI](.github/workflows/ci.yml) checks lint, generated Next.js types, TypeScript, unit tests, the production build, PostgreSQL 16 migrations, schema drift, seeding, integration tests and mobile checks. To run the database suite, set `TEST_DATABASE_URL` and `DATABASE_URL` to the same **disposable** PostgreSQL database. Run `npx prisma migrate deploy`, `npm run db:seed` and `npm run test:db`. Provider responses are simulated. Use `npm test` for the root unit suite and run `npm ci`, `npm run typecheck` and `npm test` inside `mobile-app` for the client.

Passing pushes to `main` publish `ghcr.io/<owner>/<repository>/hanzilane:<full-commit-sha>`. The homelab release workflow builds the pinned source commit separately.
