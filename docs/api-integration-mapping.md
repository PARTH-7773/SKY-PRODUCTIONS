# SKY PRODUCTIONs — Frontend ↔ API Integration Mapping

**Rule:** the existing screens, layouts, labels and navigation stay intact. Integration replaces
the *data source*, not the UI.

---

## 1. Target state layers

```
┌──────────────────────────────────────────────────────────┐
│ UI (existing pages/components)                           │
├──────────────────────────────────────────────────────────┤
│ TanStack Query hooks    (server state: lists, details)   │
├──────────────────────────────────────────────────────────┤
│ api-client + feature api modules (fetch, DTO mapping)    │
├──────────────────────────────────────────────────────────┤
│ React Context           (session user, permissions,      │
│                          UI-only state, demo fallback)   │
├──────────────────────────────────────────────────────────┤
│ localStorage            (demo data + browser preferences)│
└──────────────────────────────────────────────────────────┘
```

- **TanStack Query** owns all API data. Nothing from the database is copied into React Context.
- **React Context** keeps the current session (user/roles/permissions) and UI-only state. The
  existing `DemoStoreProvider` remains as the demo/offline fallback until each module is
  integrated, then it is reduced to non-business UI state and finally removed from the
  business path.
- **localStorage** keeps only demo seeds and browser preferences (settings mirror until the
  settings API lands).
- **React Hook Form + Zod** stay the form layer; submit handlers call mutations.

---

## 2. New frontend infrastructure

| File | Responsibility |
|---|---|
| `src/lib/api-client.ts` | base URL, fetch wrapper, envelope parsing, auth header, 401 refresh-once, error normalization |
| `src/providers/query-provider.tsx` | `QueryClientProvider`, defaults, devtools in development |
| `src/providers/session-provider.tsx` | user, permissions, login/logout, access token in memory |
| `src/lib/money.ts` | `toPaise(rupees)`, `toRupees(paise)`, safe integer guard |
| `src/lib/api-errors.ts` | map API `errors[]` to RHF `setError` |
| `src/features/<module>/api/*.ts` | endpoint functions + query/mutation hooks |
| `src/middleware.ts` | redirect unauthenticated users to `/login` |

Environment:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
```

`api-client` behaviour:

1. Attach `Authorization: Bearer <accessToken>` (memory only).
2. On `401`, call `POST /auth/refresh` once (cookie), retry the original request.
3. If refresh fails, clear session and redirect to `/login?next=<path>`.
4. Parse the standard envelope; throw `ApiError` with field errors and code.
5. Never retry non-idempotent POSTs after a network error unless an idempotency key is set.

Query defaults:

```
staleTime: 30_000
retry: (count, error) => error.status >= 500 && count < 2
refetchOnWindowFocus: false
```

Query keys: `['module', 'list', params]`, `['module', 'detail', id]`, `['module', 'stats']`.

---

## 3. Field and enum mapping

| Frontend | API | Conversion |
|---|---|---|
| `amount`, `projectValue`, `estimatedCost`, `unitCost`, `rate`, `paid` | `*Paise` | `× 100` on write, `÷ 100` on read (integer exact) |
| `"Cricket"`, `"Box Cricket"` | `CRICKET`, `BOX_CRICKET` | label ↔ enum adapter in each feature api module |
| `"In Progress"` | `IN_PROGRESS` | same |
| `"Partially Paid"`, `"Overdue"` | derived status | API returns lifecycle + derived status; adapter maps to the existing label |
| `services: string[]` | `EnquiryService[]` or `services: string[]` | labels posted as strings + optional service ids |
| `organizer` (string) | `organizerPartyId` + contact | D-3 resolution; adapter sends name/phone for lookup |
| `documents[]` metadata | `Attachment` | file upload + metadata fetch |
| `followUps[]` on invoice | `/invoices/:id/follow-ups` | separate query |

All adapters live beside the feature (`features/<module>/api/mappers.ts`) so UI components keep
their current types.

---

## 4. Screen-by-screen mapping

### 4.1 Auth / login

- Current: simulated submit, demo credentials, `router.push("/dashboard")`.
- Query/mutation: `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`.
- Session: store user + permissions in `SessionProvider`; access token in a module variable.
- Guard: `middleware.ts` checks the refresh cookie presence for route navigation; the shell
  fetches `/auth/me` on mount and redirects if invalid.
- UI states: invalid credentials error, disabled submit, rate-limit message, redirect to `next`.
- Replace demo autofill button with seeded credentials only in development builds.

### 4.2 Dashboard

| Existing element | API |
|---|---|
| 6 KPI cards + collection strip | `GET /dashboard/overview` |
| revenue/expense chart, tournament volume, collection | same overview payload (`series`) |
| recent & active tournaments | `GET /dashboard/overview` (`recentTournaments`, `activeTournaments`) |
| activity feed | `GET /dashboard/recent-activities` |

Invalidate on: tournament create/status, invoice issue/cancel, payment post/reverse, expense
approval.

### 4.3 Enquiries

| Action | API |
|---|---|
| list + search/filter/pagination | `GET /enquiries` |
| create | `POST /enquiries` |
| inspect/edit/status | `GET /enquiries/:id`, `PATCH /enquiries/:id` |
| notes | `POST /enquiries/:id/notes` |
| convert | `POST /enquiries/:id/convert` |

Invalidate: `['enquiries']`, `['tournaments']`, `['dashboard']`. Convert button is disabled while
pending and shows the created tournament link on success; 409 shows “already converted”.

### 4.4 Tournaments list

| Action | API |
|---|---|
| list/grid + filters + pagination | `GET /tournaments` |
| summary stats | same list response `meta.summary` (or `/dashboard/overview`) |
| create CTA | route unchanged |

Invalidate: `['tournaments']`, `['dashboard']` on create/update/cancel.

### 4.5 Create tournament

- `POST /tournaments` with paise conversion and organizer party resolution.
- On success: invalidate tournaments; redirect to the returned `code`.
- On validation: map API field errors to RHF fields.
- Duplicate submit disabled (`isPending`).
- Organizer autocomplete later can use `GET /parties?search=` without changing the form shape.

### 4.6 Tournament detail (10 tabs)

| Tab | API |
|---|---|
| overview | `GET /tournaments/:id` |
| requirements | `GET /tournaments/:id/requirements` |
| equipment | `GET /resource-assignments?tournamentId=` + equipment summary |
| budget | `GET /tournaments/:id/budget` |
| quotations | `GET /quotations?tournamentId=` |
| execution | `GET /tournaments/:id/execution` |
| invoices | `GET /invoices?tournamentId=` |
| payments | `GET /payments?tournamentId=` |
| expenses | `GET /expenses?tournamentId=` (replaces derived allocation) |
| documents | `GET /attachments?entityType=TOURNAMENT&entityId=` |

Tab data is fetched lazily (`enabled` per active tab). Edit uses `PATCH /tournaments/:id`.
Attachments upload via `POST /attachments`.

### 4.7 Requirements planner

- `GET /tournaments/:id/requirements`, `POST/PATCH/DELETE` items, `POST .../approve`.
- “Save Draft” → `POST /tournaments/:id/requirements` (upsert plan) or `PATCH`.
- “Submit for Approval” → `POST /tournaments/:id/requirements/approve` with `PENDING` transition
  (or dedicated submit endpoint).
- Service/equipment dropdowns: `GET /services`, `GET /equipment`.
- Invalidate `['requirements', tournamentId]`, `['tournaments', id]`, `['dashboard']`.

### 4.8 Equipment inventory

- `GET /equipment` (filters), `POST/PATCH /equipment`, `GET /equipment/availability`,
  `POST /equipment/:id/assign`, `POST /equipment/:id/maintenance`.
- The list’s `available/assigned` counters come from the API (derived server-side).
- Allocation drawer validates against the availability endpoint before submit; server remains
  authoritative on conflicts (409).
- Invalidate `['equipment']`, `['equipment', id]`, `['assignments']`.

### 4.9 Vendors & team

- `GET/POST/PATCH /vendors`, `GET/POST/PATCH /employees`.
- Vendor create resolves/creates a Party (D-3).
- Team availability changes via PATCH; assignments via `/resource-assignments`.
- Invalidate `['vendors']`, `['employees']`, `['assignments']`.

### 4.10 Budget estimation

- `GET /tournaments/:id/budget`, `POST` create, `PATCH /budgets/:id` header,
  item endpoints, `POST /budgets/:id/approve`, `GET /budgets/:id/export`.
- Totals come from the API (`estimatedCostPaise`, `byCategory`, `profitPaise`, `marginPercent`)
  so the UI and reports agree; the client may keep a local preview while editing.
- The “negotiated price” field maps to `Budget.negotiatedPricePaise` (and updates the
  tournament project value consistently on approval).
- Invalidate `['budget', tournamentId]`, `['tournaments', id]`, `['reports']`.

### 4.11 Quotations

- `GET /quotations` (existing list), `POST /quotations`, `POST /:id/revisions`,
  `POST /:id/accept|reject`, `GET /:id/pdf`.
- Line items and totals are computed server-side (paise); the client uses the returned totals.
- Status control maps to PATCH/accept/reject; illegal transitions render the API message.
- “Download PDF” opens the PDF endpoint (authenticated blob) instead of writing `.txt`.
- Invalidate `['quotations']`, `['invoices']` (accepted quote → invoice prefill).

### 4.12 Execution

- `GET /tournaments/:id/execution`; `PATCH /execution/:id/tasks/:taskId`;
  `POST /execution/:id/updates`; `POST /tournaments/:id/extra-services`;
  `PATCH /extra-services/:id`.
- Optimistic task toggle with rollback on error; invalidate execution + dashboard progress.

### 4.13 Invoices

- `GET /invoices` (filters/status), `POST /invoices`, `POST /:id/issue`, `POST /:id/cancel`,
  `GET /:id/pdf`, `POST /:id/follow-ups`, `GET /invoices/:id`.
- “Generate from quotation” fetches accepted quotations and pre-fills the drawer; creation posts
  line items from that quotation.
- `paid`/outstanding come from allocations, never from a client field.
- Invalidate `['invoices']`, `['receivables']`, `['dashboard']`, `['reports']`.

### 4.14 Payments

- `GET /payments`, `POST /payments` (with `allocations[]`), `POST /:id/reverse`.
- Current form selects one invoice → sends a single allocation; the API supports multiple
  allocations for the receivables “allocate across invoices” flow added later.
- Validate client-side against displayed outstanding, but the server re-validates with locks.
- Deep link `?action=record&invoice=<id>` resolves the invoice from the open-invoice query.
- Invalidate `['payments']`, `['invoices']`, `['receivables']`, `['dashboard']`, `['reports']`.

### 4.15 Pending payments

- `GET /receivables`, `GET /receivables/summary`,
  `POST /receivables/:invoiceId/follow-ups`.
- Row tinting uses `daysOverdue` from the API.
- CSV export remains client-side initially; later `GET /exports/receivables`.

### 4.16 Reports

- `GET /reports/:type` with `from`, `to`, `tournamentId`, `partyId`, plus
  `GET /reports/:type/export?format=csv|xlsx|pdf`.
- The existing report tables keep their columns; the API returns rows + totals.
- Print-to-PDF remains for the browser print path; server PDF is the canonical document.
- Profitability only uses the owner-approved recognition policy (D-1).

### 4.17 Settings

- `GET/PATCH /settings` replaces the localStorage settings read/write.
- Notification toggles map to `UserPreference`/`CompanySettings`.
- Reset demo data becomes a development-only action; production hides it.
- Keep a localStorage mirror only for instant theme/format preference on load.

### 4.18 Global shell

- Global search: `GET /search?q=` returning grouped results (tournaments, enquiries, invoices,
  parties). Replace the static search metadata.
- Notifications: `GET /notifications`, `PATCH /:id/read`, `POST /read-all`.
- Avatar menu uses the session user; logout calls the API and clears the query cache.
- Breadcrumbs/navigation are unchanged.

---

## 5. DataTable server-mode plan

Add optional, backward-compatible props to `components/shared/data-table.tsx`:

```
manualPagination?: boolean
pageCount?: number
pagination?: PaginationState
onPaginationChange?: (state) => void
manualSorting?: boolean
sorting?: SortingState
onSortingChange?: (state) => void
isLoading?: boolean
```

Screens pass server state; existing client-mode usage keeps working during incremental rollout.
Search/filter state stays in the page and is included in query params (optionally mirrored to the
URL).

---

## 6. Rollout order (keeps the app runnable)

1. Infrastructure: api-client, QueryClientProvider, SessionProvider, auth guard, login.
2. Parties + tournaments list/detail/create (read path first, then mutations).
3. Enquiries + conversion.
4. Requirements + services.
5. Equipment + assignments + rentals.
6. Vendors + employees + assignments.
7. Budgets.
8. Quotations.
9. Invoices + follow-ups.
10. Payments + allocations + receivables.
11. Execution + extra services.
12. Expenses (new screen or tab replacement).
13. Dashboard + reports.
14. Settings, notifications, attachments, imports/exports.
15. Remove demo business store; keep only UI/session context.
16. Final QA: every screen loading/empty/error, no fake success, no demo data path.

Each step: implement hooks → replace reads → replace mutations → verify states → update
`implementation-progress.md`.

---

## 7. Integration acceptance checklist (per screen)

- [ ] No hardcoded business records rendered.
- [ ] Loading skeleton while fetching.
- [ ] Empty state when the API returns zero rows.
- [ ] Error state with retry on failure.
- [ ] Toasts only after a successful response.
- [ ] Backend field errors attached to the correct form field.
- [ ] Submit disabled while pending; no duplicate POSTs.
- [ ] Relevant query keys invalidated after mutation.
- [ ] Search/filter/sort/pagination preserved (server-side where applicable).
- [ ] Destructive actions confirmed and reversible per business rules.
- [ ] TypeScript strict, lint clean, production build passing.
