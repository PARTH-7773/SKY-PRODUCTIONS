# SKY PRODUCTIONs — Testing Plan

**Goal:** prove business correctness (especially money), authorization and end-to-end screen
integration — not just that code compiles.
**Tools:** Jest + Supertest (API), Prisma on an isolated Neon test branch, ESLint/Prettier,
TypeScript, Next.js production build, Playwright (frontend e2e, added during Phase 8).

---

## 1. Test layers

| Layer | Scope | Tool |
|---|---|---|
| Unit | Money/rounding, allocation validation, status machines, numbering, recognition policy, mappers | Jest |
| Integration | Nest module + real Postgres test DB, transactions, constraints | Jest + Supertest |
| API e2e | Auth → module flows through HTTP, guards, validation, envelopes | Supertest |
| Frontend static | TypeScript strict, ESLint, production build | tsc, next lint, next build |
| Frontend e2e | Login, navigation, CRUD flows, loading/empty/error, reports | Playwright |
| Manual QA | Responsive layouts, accessibility, PDF/Excel output | checklist |

---

## 2. Test environment

- Separate Neon branch/database `sky_test`; `NODE_ENV=test`; short-lived JWT secrets.
- `prisma migrate deploy` before the suite; `TRUNCATE … RESTART IDENTITY CASCADE` between suites
  (test DB only — never production).
- Seed a minimal fixture: owner + finance role, two parties, one tournament, invoices A/B,
  payment fixtures.
- Factories for parties/tournaments/invoices to keep tests deterministic.
- Fixed business date injected via a `ClockService` (tests do not depend on wall clock).
- No network calls to storage/email; providers are mocked.

Commands (final names confirmed after scaffolding):

```bash
pnpm --filter api test            # unit + integration
pnpm --filter api test:e2e        # Supertest suites
pnpm --filter api test:cov
pnpm --filter web typecheck
pnpm --filter web lint
pnpm --filter web build
```

---

## 3. Financial test matrix (mandatory)

Each row asserts paise-exact values, invoice states, and report reconciliation.

| # | Scenario | Expected |
|---|---|---|
| 1 | Single invoice, full payment | outstanding 0, status PAID |
| 2 | Single invoice, partial payment | outstanding = total − paid, PARTIALLY_PAID |
| 3 | Multiple payments, one invoice | sum allocations; PAID at zero balance |
| 4 | One payment split across two invoices | example in `financial-rules.md`: 40k/20k of 50k/30k |
| 5 | Over-allocation (invoice balance) | 409 `OVER_ALLOCATION`, no rows written |
| 6 | Over-allocation (payment balance) | 400/409, no rows written |
| 7 | Payment reversal | balances restored, statuses recomputed, payment REVERSED |
| 8 | Refund/adjustment | received cash reduced, revenue unchanged |
| 9 | Invoice cancellation | only with no active allocations; excluded from receivables/revenue |
| 10 | Credit note | reduces revenue once, linked to parent |
| 11 | Organizer + sponsor invoices | separate balances, no cross-allocation |
| 12 | Expense correction | approved expense immutable; adjustment recorded |
| 13 | Quotation revision | new version; previous SENT revision unchanged |
| 14 | Extra service after confirmation | invoiceable, marked INVOICED once |
| 15 | Postponed tournament | dates change, assignments released, no revenue impact |
| 16 | Cancelled tournament | blocked with active payments; audit recorded |
| 17 | Concurrent allocation attempts | one succeeds, one 409, totals never exceed balance |
| 18 | Discount > subtotal | clamped/rejected, never negative |
| 19 | Tax rounding | integer paise, half-up, totals reconcile |
| 20 | Zero/negative amounts | validation error |

**Reconciliation assertion:** sum of invoice totals − credit notes = recognized revenue
(policy A) and equals the profitability report’s revenue column; Σ allocations = received cash;
outstanding on dashboard = receivables report total.

---

## 4. Auth and authorization tests

- Login success/failure; generic error; rate limit after N attempts.
- Refresh rotation issues a new token and rejects the old one.
- Reuse of a rotated token revokes the family.
- Logout revokes; `/auth/me` fails afterwards.
- Forgot/reset password single-use token; expired token rejected; sessions revoked.
- Change password requires the current password; other sessions revoked.
- Every protected route rejects missing/expired/invalid tokens (401).
- Permission matrix: finance cannot edit requirements; operations cannot post payments;
  staff is read-only; admin passes (403 otherwise).
- Ownership: users cannot read another user’s notifications or attachments.
- Swagger/health public only where intended.

---

## 5. Business-flow tests

- Enquiry create → status transitions → convert; second convert returns 409; notes preserved.
- Party dedupe on conversion (D-3 behaviour).
- Tournament create/update/status transitions; invalid transition 409.
- Requirements submit → approve → edit creates a revision; approved snapshot unchanged.
- Budget totals/margin; approval supersedes the previous version.
- Quotation totals with discount/tax; accepted revision copied into an invoice draft unchanged.
- Equipment availability: serialized overlap rejected; bulk quantity exceeded rejected;
  maintenance reduces availability; dates inclusive/exclusive documented.
- Rental return updates actual rental expense.
- Execution task completion drives progress; extra service lifecycle.
- Expense submit/approve/reject; only approved counts in actual cost.
- Reports: date filters inclusive; monthly aggregation; no double counting with split payments.
- Import preview rejects invalid rows; commit is all-or-nothing; duplicates detected.
- Attachments: type/size validation; unauthorized download blocked.

---

## 6. Frontend integration tests (Phase 8+)

Playwright/route checks:

1. Unauthenticated visit redirects to `/login`; login lands on the requested page.
2. Every existing route renders the same layout, title and navigation.
3. Lists show loading skeleton, then API rows; empty API → empty state; failing API → error state
   with retry.
4. Create/edit forms: server validation errors attach to fields; submit disabled while pending;
   success toast only after 2xx.
5. Search/filter/sort/pagination send the expected query params and preserve state.
6. Money displayed with Indian grouping; no client/server hydration warnings.
7. Reports match API totals to the paise; CSV/PDF downloads succeed.
8. Payment/reversal flows; invoice follow-ups; pending-payment deep link.
9. Destructive actions require confirmation; cancelled dialogs do nothing.
10. Responsive smoke at 1440/1280/768/375 with no horizontal overflow.
11. Logout clears cache and returns to `/login`; back button cannot restore protected data.

---

## 7. Static quality gates

- `tsc --noEmit` (frontend and backend) — zero errors.
- ESLint — zero errors; warnings reviewed.
- Prettier check on backend; frontend keeps existing style.
- `next build` — all routes compile/prerender.
- Nest build — `nest build` succeeds.
- Prisma — `prisma validate`, migration diff reviewed, no drift in CI.
- `pnpm audit` — no high/critical.
- No `any` added in new backend code; DTOs typed.

---

## 8. CI pipeline (planned)

```
install (frozen lockfile)
→ prisma generate + validate
→ backend lint + typecheck + unit tests
→ start test DB branch + migrate deploy
→ backend integration/e2e
→ frontend typecheck + lint + build
→ frontend e2e (against built app + API)
→ audit
```

Failures block merge. Database-dependent jobs use the test branch only.

---

## 9. Manual QA checklist

- [ ] Neon pooled/direct URLs behave correctly under load and migrations.
- [ ] Refresh-cookie flow works across tabs and after reload.
- [ ] PDFs/Excel files open and match screen totals.
- [ ] Timezone: overdue days correct at IST midnight boundaries.
- [ ] Attachments open only for authorized users.
- [ ] Audit log contains every financial action with actor/time.
- [ ] Reversal/cancel flows leave no negative balances.
- [ ] Backup restore drill completed on a Neon branch.

---

## 10. Definition of done

A module is “done” only when:

1. DTO validation and authorization exist for every route.
2. Unit + integration tests cover its financial/state rules.
3. Swagger is accurate and try-able.
4. The frontend uses the API (no demo data path) with loading/empty/error states.
5. Static checks and production build pass.
6. `docs/implementation-progress.md` is updated.
7. No known unverified claim remains in the report.
