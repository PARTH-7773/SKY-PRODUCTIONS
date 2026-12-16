# SKY PRODUCTIONs — API

NestJS 12 + Prisma 6 + Neon PostgreSQL backend for the SKY PRODUCTIONs ERP.

> **Status:** foundation only. The schema is validated and the server builds, but **no migration
> or seed has been applied** because the database named in `DATABASE_URL` does not exist yet.
> See `docs/implementation-progress.md` (blocker B-1).

## Requirements

- Node.js 24 LTS (Nest 12 requires 20.19+ / 22.12+)
- pnpm 12 via corepack: `corepack enable`
- A Neon PostgreSQL database (pooled URL for the app, direct URL for migrations)

## Setup

```bash
cd backend
corepack pnpm install
cp .env.example .env   # then fill in real values; never commit .env
corepack pnpm prisma:generate
```

Environment (see `.env.example`):

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | pooled Neon connection used by the API |
| `DIRECT_URL` | direct Neon connection used by migrations |
| `FRONTEND_URL` | exact CORS origin |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | required in production |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | initial owner for the seed |

## Scripts

```bash
corepack pnpm start:dev      # watch mode
corepack pnpm build          # nest build -> dist/
corepack pnpm start:prod     # node dist/main
corepack pnpm typecheck      # tsc --noEmit
corepack pnpm lint           # ESLint
corepack pnpm format:check   # Prettier
corepack pnpm test           # Jest unit tests
corepack pnpm test:e2e       # Supertest e2e tests
corepack pnpm prisma:validate
corepack pnpm prisma:generate
corepack pnpm prisma:migrate -- --name init
corepack pnpm prisma:seed
```

## Endpoints (current)

| Method | Path | Description |
|---|---|---|
| GET | `/health` | liveness |
| GET | `/health/ready` | database readiness (503 when unreachable) |
| GET | `/api/docs` | Swagger UI |
| GET | `/api/docs-json` | OpenAPI document |

All future business routes live under `/api/v1`.

## Response contract

```json
{ "success": true, "message": "Optional", "data": {} }
{ "success": true, "data": [], "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 } }
{ "success": false, "message": "…", "code": "VALIDATION_ERROR", "errors": [], "requestId": "…" }
```

Money is always integer **paise** (`BigInt` in the database). Dates are `YYYY-MM-DD`; timestamps
are ISO-8601 UTC. Business dates use Asia/Kolkata.

## Design decisions

- **Prisma 6.19.3** is pinned deliberately: Prisma 7+ requires ESM and driver adapters, which
  would force a CJS→ESM rewrite of the Nest baseline. Upgrade separately.
- **pnpm 12** reads build approvals from `pnpm-workspace.yaml` (`allowBuilds`), not
  `package.json#pnpm`.
- `prisma.config.ts` loads `.env` explicitly and uses `DIRECT_URL` for CLI operations when set.
- Audit foreign keys (`createdById`, `approvedById`, …) are scalar columns to keep the schema
  readable; business relations are enforced with real foreign keys.
- Rate limiting uses `express-rate-limit` middleware rather than `@nestjs/throttler`, whose
  ESM-only build Jest cannot load.
- Jest runs in ESM mode (`NODE_OPTIONS=--experimental-vm-modules`) because Nest 12 packages are
  ESM-only; `jest@29` + `ts-jest@29` are pinned and `tsconfig.spec.json` is used for tests.

## Database safety

- Never run migrations or seeds against a production branch without an explicit backup/PITR check.
- Use a separate Neon branch for tests.
- `.env` is git-ignored; only `.env.example` is committed.
