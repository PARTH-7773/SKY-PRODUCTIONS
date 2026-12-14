# SKY PRODUCTIONs — API Documentation

**Base URL:** `http://localhost:4000/api/v1` (development)
**Swagger UI:** `http://localhost:4000/api/docs`
**OpenAPI JSON:** `http://localhost:4000/api/docs-json`
**Auth:** JWT access token (`Authorization: Bearer`) + HttpOnly refresh cookie
**Content type:** `application/json` except file upload/download and PDF endpoints

---

## 1. Conventions

### Success envelope

```json
{ "success": true, "message": "Tournament created successfully", "data": { } }
```

### Paginated envelope

```json
{
  "success": true,
  "data": [],
  "meta": { "page": 1, "limit": 20, "total": 145, "totalPages": 8 }
}
```

### Error envelope

```json
{
  "success": false,
  "message": "Validation failed",
  "code": "VALIDATION_ERROR",
  "errors": [{ "field": "phone", "message": "Enter a valid Indian phone number" }],
  "requestId": "c4a6…"
}
```

Error codes: `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`,
`CONFLICT`, `OVER_ALLOCATION`, `INVALID_STATE_TRANSITION`, `DUPLICATE_REFERENCE`,
`RATE_LIMITED`, `INTERNAL_ERROR`.

### List query parameters (all list endpoints)

| Param | Type | Notes |
|---|---|---|
| `page` | int ≥ 1 | default 1 |
| `limit` | int 1–100 | default 20 |
| `search` | string | server-side `ILIKE` across documented fields |
| `sort` | string | whitelisted field, `-` prefix for desc (`-startDate`) |
| `status` | enum/csv | module-specific |
| `from`, `to` | ISO date | inclusive date filtering |
| `tournamentId`, `partyId`, `organizerId`, `sponsorId` | uuid | module-specific filters |

Unknown query keys are rejected with `VALIDATION_ERROR` (strict whitelist).

### Money and dates

- All money fields end in `Paise` and are integer JSON numbers (safe integer range).
- Dates are `YYYY-MM-DD`; timestamps are ISO-8601 UTC.
- The frontend converts paise → rupees in `lib/currency.ts` only.

### Idempotency

Financial POST endpoints accept an optional `Idempotency-Key` header; repeated keys return the
original result instead of duplicating a payment or invoice.

---

## 2. Authentication

| Method | Path | Description | Access |
|---|---|---|---|
| POST | `/auth/login` | email + password → access token + refresh cookie | public |
| POST | `/auth/refresh` | rotate refresh token → new access token | refresh cookie |
| POST | `/auth/logout` | revoke token family, clear cookie | authenticated |
| GET | `/auth/me` | current user + roles + permissions | authenticated |
| POST | `/auth/forgot-password` | send reset token (no email provider yet → dev logs) | public, rate-limited |
| POST | `/auth/reset-password` | consume reset token | public |
| POST | `/auth/change-password` | current password + new password | authenticated |

**Login request**

```json
{ "email": "owner@skyproductions.in", "password": "…" }
```

**Login response**

```json
{
  "success": true,
  "data": {
    "accessToken": "…",
    "expiresIn": 900,
    "user": {
      "id": "uuid",
      "name": "Rajesh Patel",
      "email": "owner@skyproductions.in",
      "roles": ["Owner"],
      "permissions": ["tournament:create", "invoice:issue", "payment:post"]
    }
  }
}
```

Set-Cookie: `sky_rt=<opaque>; HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth`.

---

## 3. Users, roles, permissions

| Method | Path | Description | Permission |
|---|---|---|---|
| GET | `/users` | list users | `user:read` |
| POST | `/users` | create user | `user:create` |
| GET | `/users/:id` | detail | `user:read` |
| PATCH | `/users/:id` | update/activate/deactivate | `user:update` |
| GET | `/roles` | list roles | `role:read` |
| POST | `/roles` | create role | `role:create` |
| PATCH | `/roles/:id` | update role/permissions | `role:update` |
| GET | `/permissions` | permission catalog | `role:read` |

Seeded permissions cover every module (`enquiry:*`, `tournament:*`, `equipment:*`,
`budget:*`, `quotation:*`, `invoice:*`, `payment:*`, `expense:*`, `report:read`, `settings:*`,
`user:*`, `role:*`).

---

## 4. Parties

| Method | Path | Description | Permission |
|---|---|---|---|
| GET | `/parties` | paginated list (search, category) | `party:read` |
| POST | `/parties` | create with contacts/addresses | `party:create` |
| GET | `/parties/:id` | detail incl. contacts, tournaments | `party:read` |
| PATCH | `/parties/:id` | update | `party:update` |
| DELETE | `/parties/:id` | soft delete (blocked if referenced) | `party:delete` |

---

## 5. Enquiries

| Method | Path | Description | Permission |
|---|---|---|---|
| GET | `/enquiries` | list (status, sport, date, search) | `enquiry:read` |
| POST | `/enquiries` | create | `enquiry:create` |
| GET | `/enquiries/:id` | detail + notes + follow-ups | `enquiry:read` |
| PATCH | `/enquiries/:id` | edit / status change | `enquiry:update` |
| POST | `/enquiries/:id/notes` | append note | `enquiry:update` |
| POST | `/enquiries/:id/follow-ups` | schedule follow-up | `enquiry:update` |
| PATCH | `/enquiries/:id/follow-ups/:followUpId` | complete/reschedule | `enquiry:update` |
| POST | `/enquiries/:id/convert` | create tournament (idempotent) | `enquiry:convert` |

Conversion body (optional overrides):

```json
{
  "tournamentName": "Surat Night Box Cricket Fiesta",
  "startDate": "2026-12-18",
  "endDate": "2026-12-21",
  "venue": "Surat Arena",
  "city": "Surat"
}
```

Response `201` with `{ tournamentId, tournamentCode, enquiryId }`; repeat conversion → `409
CONFLICT`.

---

## 6. Tournaments, matches, sponsors

| Method | Path | Description |
|---|---|---|
| GET | `/tournaments` | list (status, sport, organizerId, date) |
| POST | `/tournaments` | create |
| GET | `/tournaments/:id` | detail aggregate |
| PATCH | `/tournaments/:id` | update / status transition |
| DELETE | `/tournaments/:id` | cancel/archive (guarded) |
| GET | `/tournaments/:id/matches` | list matches |
| POST | `/tournaments/:id/matches` | add match |
| PATCH | `/tournaments/:id/matches/:matchId` | update match |
| GET | `/tournaments/:id/sponsors` | list sponsors |
| POST | `/tournaments/:id/sponsors` | link sponsor |
| DELETE | `/tournaments/:id/sponsors/:sponsorId` | unlink sponsor |

`GET /tournaments/:id` returns tournament, organizer party summary, and counts/totals for the
detail tabs. Heavy tab data is fetched lazily by the tab endpoints below.

**Create request** mirrors the frontend form:

```json
{
  "name": "Surat Night Box Cricket Fiesta",
  "sport": "BOX_CRICKET",
  "organizer": { "partyId": "uuid" },
  "organizerContact": { "name": "Vikram Patel", "phone": "+91 98250 44120", "email": "vikram@example.com" },
  "billingAddress": "…",
  "venue": "Surat Arena",
  "city": "Surat",
  "startDate": "2026-12-18",
  "endDate": "2026-12-21",
  "matches": 24,
  "grounds": 2,
  "expectedAudience": 8000,
  "format": "T20 knockout",
  "schedule": "18–21 Dec, 4 matches/day",
  "specialInstructions": "…",
  "paymentTerms": "50% advance, balance on completion",
  "projectValuePaise": 428000000,
  "estimatedCostPaise": 284500000
}
```

If `partyId` is omitted, the service resolves an existing party by normalized name + phone/email
or creates one (decision D-3). If both are present they must agree.

---

## 7. Services & requirements

| Method | Path | Description |
|---|---|---|
| GET | `/services` | service catalog (category filter) |
| POST | `/services` | create service |
| PATCH | `/services/:id` | update/archive |
| GET | `/service-categories` | categories |
| GET | `/tournaments/:id/requirements` | current plan + items |
| POST | `/tournaments/:id/requirements` | create plan/items |
| PATCH | `/requirements/:id` | update item |
| DELETE | `/requirements/:id` | delete draft item |
| POST | `/requirements/:id/approve` | approve/reject item |
| POST | `/tournaments/:id/requirements/approve` | approve whole plan |
| GET | `/requirements/:id/revisions` | revision history |

Approval body: `{ "status": "APPROVED" | "REJECTED", "note": "…" }`.

---

## 8. Equipment, rentals, vendors, employees, assignments

| Method | Path | Description |
|---|---|---|
| GET | `/equipment` | list (category, ownership, condition, availability) |
| POST | `/equipment` | create |
| GET | `/equipment/:id` | detail + assignments/maintenance |
| PATCH | `/equipment/:id` | update |
| GET | `/equipment/availability` | `?equipmentId&from&to&quantity` → available qty |
| POST | `/equipment/:id/assign` | assign to tournament |
| POST | `/equipment/:id/maintenance` | log maintenance |
| GET | `/rentals` | list |
| POST | `/rentals` | create header + items |
| GET | `/rentals/:id` | detail |
| PATCH | `/rentals/:id` | update/return |
| GET | `/vendors` | list |
| POST | `/vendors` | create |
| GET/PATCH | `/vendors/:id` | detail/update |
| GET | `/employees` | list |
| POST | `/employees` | create |
| GET/PATCH | `/employees/:id` | detail/update |
| GET | `/resource-assignments` | list (tournament, employee, equipment) |
| POST | `/resource-assignments` | assign crew/equipment window |
| PATCH | `/resource-assignments/:id` | update/end assignment |

Availability/assignment endpoints enforce overlap rules described in `database-design.md`.

---

## 9. Budgets

| Method | Path | Description |
|---|---|---|
| GET | `/tournaments/:id/budget` | current budget + items + revisions |
| POST | `/tournaments/:id/budget` | create budget with items |
| PATCH | `/budgets/:id` | update header/items (draft only) |
| POST | `/budgets/:id/items` | add item |
| PATCH | `/budgets/:id/items/:itemId` | edit draft item |
| DELETE | `/budgets/:id/items/:itemId` | remove draft item |
| POST | `/budgets/:id/revisions` | create revision |
| POST | `/budgets/:id/approve` | approve (locks editing) |
| GET | `/budgets/:id/export` | Excel/PDF export |

---

## 10. Quotations

| Method | Path | Description |
|---|---|---|
| GET | `/quotations` | list (status, tournament, date) |
| POST | `/quotations` | create with line items |
| GET | `/quotations/:id` | detail + all revisions |
| PATCH | `/quotations/:id` | edit draft / update status |
| POST | `/quotations/:id/revisions` | create new revision |
| POST | `/quotations/:id/accept` | mark accepted |
| POST | `/quotations/:id/reject` | mark rejected with reason |
| GET | `/quotations/:id/pdf` | PDF of current revision (`?version=`) |

Creating a revision after SENT creates a new immutable revision; old rows are untouched.

---

## 11. Execution & extra services

| Method | Path | Description |
|---|---|---|
| GET | `/tournaments/:id/execution` | plan + tasks + updates + resources |
| POST | `/tournaments/:id/execution` | create plan/tasks |
| PATCH | `/execution/:id` | update plan |
| POST | `/execution/:id/updates` | add progress update |
| PATCH | `/execution/:id/tasks/:taskId` | toggle/update task |
| POST | `/tournaments/:id/extra-services` | add extra service |
| PATCH | `/extra-services/:id` | update/mark invoiced |

---

## 12. Expenses

| Method | Path | Description |
|---|---|---|
| GET | `/expenses` | list (tournament, category, status, date) |
| POST | `/expenses` | create draft |
| GET | `/expenses/:id` | detail + attachments |
| PATCH | `/expenses/:id` | edit draft |
| POST | `/expenses/:id/submit` | submit for approval |
| POST | `/expenses/:id/approve` | approve/reject |
| POST | `/expenses/:id/attachments` | upload receipt |
| GET | `/expense-categories` | categories |

Only APPROVED expenses feed project actual cost.

---

## 13. Invoices

| Method | Path | Description |
|---|---|---|
| GET | `/invoices` | list (status, party type, tournament, due range) |
| POST | `/invoices` | create draft with items |
| GET | `/invoices/:id` | detail + items + allocations + follow-ups |
| PATCH | `/invoices/:id` | edit draft |
| POST | `/invoices/:id/issue` | issue (assigns number if draft, locks totals) |
| POST | `/invoices/:id/cancel` | cancel with reason |
| POST | `/invoices/:id/credit-notes` | create credit note |
| GET | `/invoices/:id/pdf` | PDF |
| POST | `/invoices/:id/follow-ups` | add follow-up note |
| GET | `/invoices/:id/follow-ups` | follow-up history |

Outstanding is returned as `outstandingPaise` (derived). `paidPaise` is the sum of active
allocations.

---

## 14. Payments, allocations, reversals

| Method | Path | Description |
|---|---|---|
| GET | `/payments` | list (party, tournament, method, date, status) |
| POST | `/payments` | post payment + optional allocations (transaction) |
| GET | `/payments/:id` | detail + allocations + adjustments |
| POST | `/payments/:id/allocations` | allocate to additional invoice |
| POST | `/payments/:id/reverse` | reverse whole payment |
| POST | `/payments/:id/refund` | record refund/adjustment |

**Post payment with split allocation**

```json
{
  "partyId": "uuid",
  "tournamentId": "uuid",
  "date": "2026-12-20",
  "method": "BANK_TRANSFER",
  "reference": "UTR-88910233",
  "amountPaise": 6000000,
  "notes": "Part settlement",
  "allocations": [
    { "invoiceId": "inv-a", "amountPaise": 4000000 },
    { "invoiceId": "inv-b", "amountPaise": 2000000 }
  ]
}
```

`400` if allocations exceed the payment; `409 OVER_ALLOCATION` if an invoice balance is
insufficient; all-or-nothing transaction.

**Reverse** body: `{ "reason": "Cheque bounced", "reverseAllocations": true }` — creates
reversal state, never deletes rows.

---

## 15. Receivables, dashboard, reports

| Method | Path | Description |
|---|---|---|
| GET | `/receivables` | outstanding/overdue list + filters |
| GET | `/receivables/summary` | totals, overdue buckets, due-this-week |
| POST | `/receivables/:invoiceId/follow-ups` | follow-up |
| GET | `/dashboard/overview` | KPIs + chart series + collection split |
| GET | `/dashboard/recent-activities` | recent audit-derived feed |
| GET | `/reports/revenue` | revenue by tournament/period |
| GET | `/reports/expenses` | expenses by category/tournament |
| GET | `/reports/profitability` | recognized revenue − approved expenses |
| GET | `/reports/receivables` | outstanding by party/tournament |
| GET | `/reports/tournaments` | portfolio report |
| GET | `/reports/organizers` | organizer billing/collection |
| GET | `/reports/sponsors` | sponsor billing/collection |
| GET | `/reports/estimated-vs-actual` | budget vs expense variance |
| GET | `/reports/equipment-rental` | rental cost by equipment/tournament |
| GET | `/reports/monthly` | monthly finance series |
| GET | `/reports/:type/export` | CSV/XLSX/PDF with filters |

All report queries return pre-aggregated totals; the frontend must not re-sum rows in a way that
double counts.

---

## 16. Settings, attachments, notifications, imports

| Method | Path | Description |
|---|---|---|
| GET | `/settings` | company profile, tax, numbering, preferences |
| PATCH | `/settings` | update (permission `settings:update`) |
| GET | `/settings/tax-rates` | configured tax rates |
| POST/PATCH | `/settings/tax-rates` … | manage rates |
| POST | `/attachments` | multipart upload (`entityType`, `entityId`) |
| GET | `/attachments/:id` | authorized download |
| DELETE | `/attachments/:id` | remove (permission) |
| GET | `/notifications` | current user notifications |
| PATCH | `/notifications/:id/read` | mark read |
| POST | `/notifications/read-all` | mark all read |
| GET | `/imports/templates/:entity` | XLSX template |
| POST | `/imports/:entity/preview` | validate + preview rows |
| POST | `/imports/:entity/commit` | transactional import |
| GET | `/exports/:entity` | XLSX/CSV export |

Import entities: enquiries, tournaments, equipment, vendors, employees, budgets, expenses,
invoices, payments.

---

## 17. Health

| Method | Path | Description |
|---|---|---|
| GET | `/health` | liveness (no auth) |
| GET | `/health/ready` | DB connectivity check |

---

## 18. Status transitions (API-enforced)

- Enquiry: `NEW → CONTACTED → DISCUSSION → QUOTATION_PREPARATION → NEGOTIATION → WON/LOST`;
  `CONVERTED` is represented by `WON` + `convertedTournamentId`.
- Tournament: `DRAFT → CONFIRMED → PLANNING → READY → IN_PROGRESS → COMPLETED`; `POSTPONED`
  reachable before `IN_PROGRESS`; `CANCELLED` only with permission and no posted payments.
- Quotation: `DRAFT → SENT → NEGOTIATION → ACCEPTED/REJECTED`; `EXPIRED` computed by validity.
- Invoice: `DRAFT → ISSUED → CANCELLED` (paid/partial/overdue are derived).
- Payment: `POSTED → REVERSED`; allocations `ACTIVE → REVERSED`.
- Expense: `DRAFT → SUBMITTED → APPROVED/REJECTED`.

Illegal transitions return `409 INVALID_STATE_TRANSITION`.
