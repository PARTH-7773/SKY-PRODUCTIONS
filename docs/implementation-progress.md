# SKY PRODUCTIONs — Implementation Progress

**Last updated:** 16 Dec 2026
**Current phase:** Phase 2 — backend foundation (code complete, DB blocked)
**Backend status:** NestJS + Prisma scaffolded and building; **no migration or seed has run**

> **Repository layout change (15–16 Dec 2026):** the project now lives under `app/`
> (`app/frontend`, `app/backend`, `app/docs`). After the move, pnpm's `node_modules` junctions
> still pointed at the old `SKY/backend` path, which broke `nest build` with
> `Cannot find module ...app\backend\node_modules\@nestjs\cli\bin\nest.js`. Fixed by deleting
> `app/backend/node_modules` and re-running `corepack pnpm install --frozen-lockfile`; no
> dependency or lockfile changes. Paths in older docs may still say `backend/` — read them as
> `app/backend/`.

---

## Phase status

| Phase | Status | Notes |
|---|---|---|
| 1. Repository audit | ✅ complete | `frontend-audit.md` |
| 2. Backend foundation | ⏳ in progress | schema/build/health/Swagger done; DB target blocked |
| 3. Authentication | ⬜ pending | needs JWT secrets + admin password |
| 4. Core business modules | ⬜ pending | parties, enquiries, tournaments, services, requirements |
| 5. Resource management | ⬜ pending | equipment, rentals, vendors, employees, assignments |
| 6. Financial modules | ⬜ pending | needs D-1/D-2 before finalizing reports |
| 7. Project execution | ⬜ pending | |
| 8. Frontend API integration | ⬜ pending | TanStack Query, api-client, auth guard |
| 9. Advanced features | ⬜ pending | Excel, PDF, attachments, notifications |
| 10. QA | ⬜ pending | Jest/Supertest/Playwright + builds |

Legend: ✅ done · ⏳ in progress · ⬜ not started · ⛔ blocked

---

## Phase 1 deliverables (completed)

- `docs/frontend-audit.md` — routes, fields, forms, filters, actions, states, gaps.
- `docs/backend-architecture.md` — modular monolith, modules, request lifecycle, security, ops.
- `docs/database-design.md` — Prisma model plan, enums, constraints, indexes, ERD.
- `docs/api-documentation.md` — `/api/v1` catalog, envelopes, payloads, transitions.
- `docs/api-integration-mapping.md` — per-screen endpoints, query keys, rollout order.
- `docs/business-workflows.md` — enquiry→cash lifecycle, approvals, cancellation rules.
- `docs/financial-rules.md` — paise, allocation invariants, profit vs cash, policy decisions.
- `docs/security-plan.md` — authN/authZ, RBAC, uploads, rate limits, deployment checklist.
- `docs/testing-plan.md` — unit/integration/e2e matrix incl. 20 financial scenarios.
- `docs/implementation-progress.md` — this file.

### Audit facts recorded

- 17 routes + custom 404; all built and smoke-tested previously.
- 29 `DemoStoreProvider` methods; localStorage keys
  `sky-productions-demo-v1` and `sky-productions-settings-v1`.
- Money is rupees/number on the client; backend uses integer paise.
- No TanStack Query, no auth enforcement, no real PDF/Excel, no expenses screen.
- `README.md` mentions `xlsx` but it is not installed.
- Layout is `app/frontend` + `app/backend` (single `app/` container; not the `apps/web`+`apps/api`
  monorepo convention).

---

## Phase 2 — backend foundation (completed code)

### Stack decisions

| Item | Decision | Reason |
|---|---|---|
| Node | 24.20.0 (LTS) | meets Nest 12 requirement (20.19+/22.12+) |
| NestJS | 12.6.3 | current stable |
| Prisma | 6.19.3 | last CJS-friendly line; Prisma 7+ requires ESM/driver-adapter rewrite. Upgrade is a planned, isolated change. |
| TypeScript | 6.0.3 | required by `@nestjs/cli` 12 / `@nestjs/schematics` 12 |
| Package manager | pnpm 12.29.0 via corepack, backend-local | frontend remains npm-installed until integration; avoids a risky lockfile migration |
| pnpm build approvals | `allowBuilds` in `backend/pnpm-workspace.yaml` | pnpm 12 no longer reads `package.json#pnpm` |

### Files created

```
backend/
  package.json, tsconfig.json, tsconfig.build.json, nest-cli.json
  prisma.config.ts, .env.example, .gitignore
  pnpm-workspace.yaml
  jest.config.cjs, tsconfig.spec.json, test/jest-e2e.json, test/setup-env.ts
  eslint.config.mjs, .prettierrc, .prettierignore
  prisma/schema.prisma
  src/main.ts, src/app.module.ts
  src/config/env.validation.ts (+ spec)
  src/database/prisma.module.ts, prisma.service.ts
  src/common/http/api-response.ts
  src/common/interceptors/response.interceptor.ts
  src/common/filters/http-exception.filter.ts
  src/common/middleware/request-id.middleware.ts
  src/common/pipes/validation.pipe.ts
  src/common/money.ts (+ spec)
  src/health/health.controller.ts, health.module.ts
  test/health.e2e-spec.ts
```

### Implemented behaviour

- Global prefix `api/v1`; health routes excluded at `/health` and `/health/ready`.
- Success envelope `{ success, message?, data }`; paginated envelope
  `{ success, data, meta }`; error envelope with `code`, `errors[]`, `requestId`.
- Validation pipe: whitelist, reject unknown fields, field-level error mapping.
- Global exception filter: HTTP, validation, Prisma `P2002/P2025/P2003/P2014`, no stack leakage.
- Request ID middleware (accepts safe incoming header, otherwise UUID).
- Helmet, CORS from `FRONTEND_URL`, cookie parser, 1 MB JSON/urlencoded limits, trust proxy.
- Rate limiting via `express-rate-limit` middleware (same `{ code: 'RATE_LIMITED' }` envelope).
  `@nestjs/throttler` was removed: it ships ESM-only JS without `"type": "module"`, which Jest
  cannot load, and a middleware limiter keeps the global filter/envelope behaviour identical.
- Prisma service with graceful shutdown and non-fatal initial connection failure.
- Swagger at `/api/docs` (JSON at `/api/docs-json`), bearer auth scheme.
- Money utilities: decimal-string rupee→paise, half-up percentage, no float financial maths.
- Full Prisma schema for every model in `database-design.md` (validated and formatted).
- Jest + ts-jest, Supertest e2e harness, ESLint 10 flat config, Prettier.

### Verification log (actual results)

| Check | Result |
|---|---|
| `pnpm install` (pnpm 12.29.0) | ✅ clean; Prisma build scripts approved |
| `pnpm peers check` | ✅ no peer issues |
| `prisma format` / `prisma validate` | ✅ schema valid |
| `prisma generate` | ✅ client 6.19.3 generated |
| `tsc --noEmit` | ✅ 0 errors |
| `nest build` | ✅ `dist/` emitted |
| Runtime `/health` | ✅ 200 `{ success: true, data: { status: "ok" } }` (port from `.env`) |
| Runtime `/health/ready` | ⛔ 503 — database target missing (see below) |
| Runtime 404 envelope | ✅ `NOT_FOUND` + `requestId`, rate-limit headers present |
| Swagger `/api/docs` + `/api/docs-json` | ✅ 200, correct title/security scheme |
| `pnpm lint` | ✅ 0 problems |
| `pnpm format:check` | ✅ all files Prettier-clean |
| Unit tests (`pnpm test`) | ✅ 2 suites, **16 tests passed** |
| E2E tests (`pnpm test:e2e`) | ✅ 1 suite, **3 tests passed** (Prisma stubbed) |

### Database discovery (important)

The pooled credentials in `backend/.env` are valid: TLS and authentication succeed. However the
database named in the URL (`SKY-DB`) **does not exist** on that Neon endpoint. A read-only
inspection of `pg_database` on the same endpoint returned only:

```
neondb, postgres, template1
```

Therefore `/health/ready` correctly reports `503 SERVICE_UNAVAILABLE`; this is a configuration
problem, not an application bug. No database was created or modified. No migration has run.

The direct host (pooler suffix removed) is reachable and uses the same credentials, so a
`DIRECT_URL` can be derived once the database name is confirmed.

---

## Blockers / required from the owner

| ID | Blocker | Impact |
|---|---|---|
| **B-1** | Database target: create `SKY-DB`, use `neondb`, or supply a corrected URL | migration + seed |
| **B-2** | `DIRECT_URL` for migrations (or approval to derive it by removing `-pooler`) | migration + seed |
| **B-3** | JWT access/refresh secrets (or approval to generate into local `.env`) | Phase 3 auth |
| **B-4** | Initial admin email/password (or approval to generate once) | seed + login |
| **D-1** | Revenue recognition policy | profitability/dashboard reports |
| **D-2** | Tax/GST configuration | invoices, quotations, PDFs |
| **D-3** | Party resolution for free-text organizer | dedupe on create/convert |
| **D-4** | Document numbering format / FY reset | numbering service |
| **D-5** | Dedicated Expenses screen vs aggregate tab | frontend scope |
| **D-6** | Attachment storage credentials | document upload |

Nothing above is guessed. Until B-1/B-2 are resolved, **no migration, seed, or DB-backed test is
claimed as verified**.

---

## Tests executed (14 Dec 2026)

- `tsc --noEmit`: 0 errors.
- `nest build`: success.
- `pnpm lint`: 0 problems. `pnpm format:check`: all files clean.
- `pnpm test`: 16/16 unit tests pass (`money.spec.ts` 12, `env.validation.spec.ts` 4).
- `pnpm test:e2e`: 3/3 health tests pass with `PrismaService` overridden (no DB needed):
  liveness envelope + request ID, readiness 200 when DB healthy, readiness 503 error envelope
  when down.
- Runtime smoke test against `dist/main.js`: `/health` 200, `/health/ready` 503 (expected: no
  database), `/api/docs` 200, unknown `/api/v1/*` returns the `NOT_FOUND` error envelope with
  rate-limit headers and `requestId`.
- Frontend verification remains valid from the previous phase: `tsc --noEmit`, `next lint`,
  clean `next build` (20/20 routes), production smoke test.

### Tooling notes (non-obvious)

- Nest 12 packages are **ESM-only**, so Jest runs with `NODE_OPTIONS=--experimental-vm-modules`,
  `extensionsToTreatAsEsm`, and ts-jest `useESM`. `jest@29.7.0` + `ts-jest@29` + `@types/jest@29`
  are pinned; Jest 30 fails with `Cannot read properties of undefined (reading 'bind')` in this
  setup. `rxjs` and `@prisma/client` are mapped to their CJS builds via `moduleNameMapper`.
- `test/setup-env.ts` polyfills `Headers`/`FormData` for Jest's node environment because
  `@nestjs/common` 12 references them at import time.
- `tsconfig.spec.json` exists because TypeScript 6 requires an explicit `rootDir` when tests add
  a second top-level folder; it is used only by Jest.
- The API listens on the `PORT` from `.env` (currently **5050**), not the 4000 default used in
  some docs/examples.

---

## Current risks

- No migration/seed has run; the schema is validated but not applied.
- Financial policy decisions pending; provisional profitability must not be presented as final.
- Frontend demo data must stay until each replacement screen is connected and verified.
- Prisma 6.19.3 is intentional; do not “upgrade” to Prisma 7/8 without an ESM/driver-adapter plan.
- `ignoreDeprecations: "6.0"` in `tsconfig.json` is temporary; revisit for TypeScript 7.

---

## Resume instructions

1. Read this file and the referenced docs.
2. Inspect `app/backend/` and `app/frontend/`; check `git status`.
3. Check whether `app/backend/.env` now has a valid database name, `DIRECT_URL`, JWT secrets and
   admin seed variables (without printing values).
4. Resolve B-1/B-2, then run `corepack pnpm prisma:migrate -- --name init` and
   `corepack pnpm prisma:seed` from `app/backend`.
5. Continue with Phase 3 (auth), then modules in order.
6. Update this file after every completed module and every test run.
