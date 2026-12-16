# SKY PRODUCTIONs — Backend Architecture

**Pattern:** modular monolith
**Runtime:** Node.js 24 (matches the environment; LTS-compatible)
**Framework:** NestJS 11 (TypeScript strict)
**Database:** Neon Serverless PostgreSQL
**ORM:** Prisma (pinned at install; schema uses `DATABASE_URL` + `DIRECT_URL`)
**API style:** REST, versioned `/api/v1`
**Documentation:** Swagger / OpenAPI at `/api/docs`

---

## 1. Repository layout (retained, not moved)

```
SKY/
├── frontend/                     # existing Next.js app (unchanged location)
├── backend/                      # NestJS application (this phase)
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── src/
│   │   ├── main.ts
│   │   ├── app.module.ts
│   │   ├── config/               # env schema + config service
│   │   ├── common/               # filters, interceptors, guards, decorators, pipes
│   │   ├── database/             # PrismaModule / PrismaService
│   │   ├── modules/              # business modules
│   │   └── health/
│   ├── test/                     # e2e (Supertest)
│   ├── .env.example
│   └── package.json
├── docs/
├── pnpm-workspace.yaml           # packages: frontend, backend
├── package.json                  # root scripts only
├── tsconfig.base.json
└── README.md
```

**Decision:** the repository already uses `frontend/` and `backend/`. Creating `apps/web` /
`apps/api` would move verified code for no functional gain, so the existing layout is kept and
wrapped in a pnpm workspace. (The brief allows retaining an existing structure.)

**Decision:** pnpm is the workspace package manager. The frontend’s existing npm lockfile is
migrated during Phase 2; source files are not touched by that migration.

**Decision:** no `packages/shared` workspace initially. The frontend already owns its domain
types; duplicating a few DTO types in the backend avoids a transpilation boundary in Next.js.
If drift becomes a problem, a pure-type shared package can be introduced later without moving
runtime code.

---

## 2. Module map

| Module | Responsibility | Key dependencies |
|---|---|---|
| `auth` | login, refresh rotation, logout, password reset/change, session revocation | users, audit |
| `users` | users, roles, permissions, activation | auth |
| `parties` | organizers/sponsors/vendors, contacts, addresses | — |
| `enquiries` | pipeline, notes, follow-ups, conversion | parties, tournaments |
| `tournaments` | tournament lifecycle, matches, sponsors, contacts | parties |
| `services` | service catalog/categories | — |
| `requirements` | plans, items, revisions, approval | tournaments, services, equipment |
| `equipment` | categories, equipment, assets, assignments, maintenance | tournaments |
| `rentals` | rental headers/items/vendors | equipment, parties |
| `vendors` | vendor records + services | parties |
| `employees` | crew records | — |
| `resource-assignments` | crew/equipment assignment windows | tournaments, employees, equipment |
| `budgets` | budget header, items, revisions, approval | tournaments |
| `quotations` | quotations, items, revisions, accept/reject, PDF | tournaments, parties |
| `execution` | execution plan, tasks, updates, extra services | tournaments |
| `expenses` | expense records, categories, approval, receipts | tournaments, vendors, employees |
| `invoices` | invoices, items, revisions, issue/cancel, PDF | tournaments, parties |
| `payments` | payments, allocations, reversals, adjustments | invoices |
| `receivables` | outstanding/overdue queries, follow-ups | invoices, payments |
| `reports` | aggregation endpoints | all financial modules |
| `dashboard` | overview + recent activity | reports |
| `settings` | company profile, tax config, document numbering, preferences | — |
| `attachments` | upload/download abstraction | storage |
| `notifications` | in-app notifications, read state | all modules |
| `audit` | audit log writes and listing | users |
| `health` | liveness/readiness | database |

Cross-cutting code lives only in `common/` and `database/`; business modules never import each
other’s controllers.

---

## 3. Request lifecycle

```
HTTP
 → Helmet
 → CORS (allow-list)
 → cookie parser
 → rate limiter (global + route overrides)
 → body validation (ValidationPipe: whitelist, forbidNonWhitelisted, transform)
 → JWT guard (global, @Public opt-out)
 → Permissions guard (@RequirePermissions)
 → controller (DTO in)
 → service (Prisma transaction where money is involved)
 → response envelope interceptor
 → exception filter (AppException / Prisma errors / unknown)
 → audit interceptor (successful mutations)
```

- **Global prefix** `/api/v1`; Swagger excluded from the prefix or served at `/api/docs`.
- **Validation** uses `class-validator` + `class-transformer`; frontend Zod schemas mirror the
  same rules (phone regex, positive money, date ordering).
- **Response envelope** is applied by an interceptor; exceptions produce the error envelope.
- **Idempotency**: payment references unique per tenant/business; conversion endpoints guard
  against repeat conversion.

---

## 4. Configuration

`src/config/env.validation.ts` validates process env at boot with Zod and fails fast.

Required variables (see `backend/.env.example`):

```
NODE_ENV, PORT
DATABASE_URL, DIRECT_URL
JWT_ACCESS_SECRET, JWT_REFRESH_SECRET
JWT_ACCESS_EXPIRES_IN, JWT_REFRESH_EXPIRES_IN
FRONTEND_URL
APP_NAME, APP_CURRENCY
STORAGE_* (optional until attachments are enabled)
```

`ConfigService` exposes typed getters; no `process.env` reads inside business modules.
Secrets are never logged. `.env` is git-ignored (already covered by the root `.gitignore`).

The local `backend/.env` currently contains only a pooled `DATABASE_URL`. `DIRECT_URL`, JWT
secrets and the seed admin password are still required (tracked in
`implementation-progress.md`).

---

## 5. Prisma and database access

- One `PrismaService` (`@Global`) extending `PrismaClient`, constructed with
  `datasourceUrl = DATABASE_URL`; migrations use `DIRECT_URL` via `prisma.config.ts`/env.
- `onModuleInit` connects once; `onModuleDestroy`/`beforeApplicationShutdown` disconnects
  gracefully; `enableShutdownHooks`.
- The Prisma client is never instantiated per request.
- Neon specifics:
  - pooled URL for the application (PgBouncer);
  - direct URL for `prisma migrate` and seed;
  - `?sslmode=require&pgbouncer=true&connection_limit=1` handling documented in `.env.example`;
  - retry only idempotent reads on transient connection errors.
- **Transactions:** all financial mutations run inside `prisma.$transaction`. Where concurrency
  matters (invoice balance, payment allocation), the service reads the invoice row with
  `SELECT ... FOR UPDATE` (raw query) or relies on an atomic guarded update; isolation is
  `Serializable` for allocation paths. Allocations are validated after locking.
- **Money columns:** `BigInt` paise (`amount_paise`). Prisma `BigInt` is serialized explicitly
  to a safe representation by the response layer (see API doc). Never `Float`/`Decimal` drift
  in application math.
- **Soft deletion:** `deletedAt` on Party, Equipment, Employee, Vendor, User; financial
  documents are never hard-deleted.
- **Timestamps:** `createdAt`, `updatedAt` on every model; actor fields
  (`createdById`, `updatedById`) on financial documents.

---

## 6. API envelope

Success:

```json
{ "success": true, "message": "…", "data": { }, "meta": { } }
```

Error:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "email", "message": "Enter a valid email address" }],
  "code": "VALIDATION_ERROR",
  "requestId": "…"
}
```

- `meta` carries `page`, `limit`, `total`, `totalPages`, and optional cursor.
- HTTP codes: 200/201/204, 400, 401, 403, 404, 409, 422, 429, 500. Financial conflicts use 409.
- No stack traces in production responses; `requestId` correlates with server logs.

---

## 7. Authentication and session design

- **Passwords:** Argon2id (preferred) with a bcrypt fallback only if the native module cannot
  be installed; parameters documented in `security-plan.md`.
- **Access token:** short-lived JWT (15 m), returned in the login/refresh response body, held in
  memory by the frontend (never localStorage), sent as `Authorization: Bearer`.
- **Refresh token:** opaque random value, SHA-256 hashed in `RefreshToken`, delivered as an
  `HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth` cookie.
- **Rotation:** each refresh revokes the old token and issues a new one; reuse of a revoked
  token revokes the whole token family and is audited.
- **Logout:** revokes the family and clears the cookie.
- **Route protection:** global `JwtAuthGuard` with `@Public()` for login/refresh/health/docs.
- **Authorization:** `@RequirePermissions('invoice:issue')` enforced by `PermissionsGuard`
  backed by `UserRole → RolePermission → Permission`. Hiding UI is never the control.
- **CORS:** exact `FRONTEND_URL` origin, `credentials: true`.
- **CSRF:** refresh/logout rely on the cookie; `SameSite=Strict` + `Origin` check. Access-token
  requests are CSRF-resistant by construction.

---

## 8. Financial service rules in code

All financial writes go through dedicated services, never directly through controllers.

- `MoneyService`: paise arithmetic, percentage application, allocation rounding, formatting
  helpers (server-side PDF/Excel only).
- `InvoiceBalanceService`: computes `outstanding = totalPaise − activeAllocatedPaise`.
- `PaymentAllocationService`: transactional, locks invoice rows, validates
  `0 < allocation ≤ outstanding`, `sum(allocations) ≤ payment.amount`, supports one payment
  across many invoices, records adjustments/reversals instead of deletes.
- `NumberingService`: transactional sequence per document type and financial year
  (`QTN-2026-001`, `INV-2026-001`, `PAY-2026-001`), driven by settings, never by `count(*)`.
- `RevenueRecognitionService`: implements the owner-approved policy behind one switch so
  reports do not embed assumptions.
- `ReportService`: aggregation queries with `groupBy`/SQL; joins are written to avoid
  double counting (aggregate children before joining parents, or use correlated subqueries).

---

## 9. Storage, Excel, PDF, notifications

- **StorageService** interface with `LocalStorageProvider` (development) and
  `S3CompatibleProvider` (R2/S3). Stores metadata in `Attachment`; access checks per entity.
- **ExcelModule** uses ExcelJS: template generation, validated import preview, transactional
  commit, duplicate detection.
- **PdfModule** renders quotations, invoices, reports from HTML templates (server-side
  Chromium or a PDF library — decision deferred until deployment constraints are known;
  default plan: handlebars + Playwright/Puppeteer in a worker, with company settings injected).
- **Notifications** are DB rows (`Notification`) with type, entity reference, read state.
  Email is disabled until provider credentials are configured.

---

## 10. Observability and operations

- Structured logs (pino or Nest logger JSON) with request id, user id, route, latency.
- Health: `/health` (liveness) and `/health/ready` (DB `SELECT 1`).
- Rate limits: global 100/min/IP; auth 10/min/IP; imports 5/min/user.
- Audit writes are non-blocking for the business transaction but must not be silently lost;
  failures are logged with the entity id.
- Graceful shutdown closes Prisma and the HTTP server.

---

## 11. Environment strategy

| Environment | Database | Notes |
|---|---|---|
| development | Neon branch `dev` | pooled app URL + direct migration URL |
| test | separate Neon branch/database | migrations applied, truncated between suites |
| production | Neon `main` | `prisma migrate deploy` only, never `db push` |

Destructive test commands must never target production. Seed data is idempotent and only runs
with `NODE_ENV !== production` unless explicitly forced.

---

## 12. Dependency baseline (to be pinned at install)

- `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`, `@nestjs/config`
- `@nestjs/swagger`, `@nestjs/jwt`, `@nestjs/passport`, `passport-jwt`
- `@nestjs/throttler`, `helmet`, `cookie-parser`, `class-validator`, `class-transformer`
- `@prisma/client`, `prisma` (dev)
- `argon2`, `zod`
- `exceljs`
- `jest`, `ts-jest`, `supertest`, `@types/*`, eslint, prettier

Exact versions are recorded in `implementation-progress.md` once installed.
