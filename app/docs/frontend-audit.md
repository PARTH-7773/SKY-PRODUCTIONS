# SKY PRODUCTIONs — Frontend Audit

**Audit date:** 14 Dec 2026
**Auditor:** OpenCode
**Source of truth:** actual code in `frontend/` (not the specification text)
**Scope:** existing Next.js application, its data model, forms, screens and interactions

---

## 1. Repository layout (as found)

```
SKY/
├── backend/                  # empty except a local .env (pooled Neon URL)
├── frontend/                 # working Next.js application
│   ├── src/app/              # App Router routes
│   ├── src/components/       # layout, shared, ui, charts
│   ├── src/features/         # one module per screen
│   ├── src/lib/              # currency, dates, selectors, mock data, validation
│   ├── src/providers/        # React Context demo store
│   ├── src/constants/        # navigation / breadcrumbs / global search
│   ├── src/types/            # domain TypeScript interfaces
│   ├── package.json / lock
│   └── next.config.ts, tailwind.config.ts, tsconfig.json
├── docs/                     # created by this audit
├── stitch-reference/         # design reference (read-only)
├── UI/                       # original Stitch ZIP (read-only)
├── .gitignore
└── README.md
```

The repository already uses `frontend/` + `backend/`, not `apps/web` + `apps/api`. Per the
brief, that structure is retained rather than moving working code.

---

## 2. Installed frontend stack (verified from `frontend/package.json`)

| Layer | Package / version |
|---|---|
| Framework | `next@15.5.29` (App Router) |
| UI runtime | `react@19.1.0`, `react-dom@19.1.0` |
| Language | TypeScript 5, strict |
| Styling | `tailwindcss@3.4.19` with custom tokens |
| Primitives | Radix UI (dialog, dropdown, tabs, select, slot, label), CVA |
| Icons | `lucide-react@^0.468.0` |
| Charts | `recharts@^3.11.3` |
| Tables | `@tanstack/react-table@^8.21.3` |
| Forms | `react-hook-form@^7.93.0`, `zod@^3.25.76`, `@hookform/resolvers@^5.2.2` |
| Toast | `sonner@^2.0.8` |
| Utilities | `date-fns@^4.1.0`, `clsx`, `tailwind-merge` |
| State | React Context + `useState` + `localStorage` |
| API state | **not installed** (`@tanstack/react-query` absent) |
| Excel | **not installed** (`xlsx` is mentioned in `README.md` but absent from `package.json`) |

Correction for the README: there is no `xlsx` dependency today. Excel work will use
`exceljs` on the backend and optionally a thin frontend upload/download client.

---

## 3. Route inventory

| Route | Feature file | Purpose |
|---|---|---|
| `/` | `src/app/page.tsx` | redirects to `/dashboard` |
| `/login` | `features/auth/login-page.tsx` | branded login (simulated) |
| `/dashboard` | `features/dashboard/dashboard-page.tsx` | KPIs, charts, recent projects |
| `/enquiries` | `features/enquiries/enquiries-page.tsx` | pipeline list + create/inspect/convert |
| `/tournaments` | `features/tournaments/tournaments-page.tsx` | portfolio table + grid |
| `/tournaments/new` | `features/tournaments/new-tournament-page.tsx` | create tournament form |
| `/tournaments/[id]` | `features/tournaments/tournament-detail-page.tsx` | 10-tab project workspace |
| `/requirements` | `features/requirements/requirements-page.tsx` | technical requirements planner |
| `/equipment` | `features/equipment/equipment-page.tsx` | inventory, allocation, maintenance |
| `/vendors-team` | `features/vendors-team/vendors-team-page.tsx` | vendors + crew |
| `/budgets` | `features/budgets/budgets-page.tsx` | cost sheet + profitability |
| `/quotations` | `features/quotations/quotations-page.tsx` | proposal creation/revision/status |
| `/execution` | `features/execution/execution-page.tsx` | checklist + extra services |
| `/invoices` | `features/invoices/invoices-page.tsx` | invoicing + follow-ups |
| `/payments` | `features/payments/payments-page.tsx` | payment posting + allocation |
| `/pending-payments` | `features/pending-payments/pending-payments-page.tsx` | receivables + follow-ups |
| `/reports` | `features/reports/reports-page.tsx` | 9 financial report types |
| `/settings` | `features/settings/settings-page.tsx` | company/browser settings |
| `/_not-found` | `src/app/not-found.tsx` | branded 404 |

Shared chrome: `components/layout/app-shell` composition via `(dashboard)/layout.tsx`
(256 px collapsible navy sidebar, 64 px topbar, breadcrumbs, global search, notifications,
quick actions, avatar menu, mobile drawer).

---

## 4. State management and persistence (verified)

- Single global provider: `DemoStoreProvider` in `src/providers/demo-store.tsx`.
- `useState` holds a `DemoData` object; `useDemoStore()` exposes data + mutation methods.
- Hydration flag + `DemoHydrationBoundary` avoid SSR/client mismatch.
- Persistence:
  - `sky-productions-demo-v1` — entire demo dataset.
  - `sky-productions-settings-v1` — workspace settings (separate `useEffect` in Settings).
- Settings are not part of `DemoData`; “reset demo data” does not clear settings.
- Known imperfection: strictly typed `localStorage` payload validation only checks three arrays
  (`tournaments`, `invoices`, `payments`) before trusting the rest.

Store methods (current UI contract):

```
addEnquiry, updateEnquiry, convertEnquiry
addTournament, updateTournament
addRequirement, updateRequirement, deleteRequirement
addEquipment, updateEquipment, allocateEquipment
addVendor, updateVendor
addTeamMember, updateTeamMember
addBudgetLine, updateBudgetLine, deleteBudgetLine
addQuotation, updateQuotation, reviseQuotation
addInvoice, updateInvoice, recordPayment, addFollowUp
toggleExecutionTask, addExtraService, setExtraServiceStatus
resetDemoData
```

---

## 5. Domain model (from `src/types/index.ts`)

All fields below are camelCase on the client and currently hold **rupee numbers**, not paise.

- **Tournament** — `id`, `code`, `name`, `sport`, `organizer`, `organizerContact`, `phone`,
  `email`, `billingAddress`, `venue`, `city`, `startDate`, `endDate`, `matches`, `grounds`,
  `expectedAudience`, `format`, `schedule`, `specialInstructions`, `paymentTerms`,
  `projectValue`, `estimatedCost`, `actualExpenses`, `received`, `status`, `paymentStatus`,
  `progress`, `createdAt`, `timeline[]`, `tasks[]`, `documents[]`.
- **Enquiry** — `id`, `tournamentName`, `organizer`, `contactPerson`, `phone`, `email`,
  `sport`, `eventDate`, `city`, `services[]`, `estimatedBudget`, `status`, `notes`, `createdAt`.
- **Requirement** — `id`, `tournamentId`, `category`, `item`, `specifications`, `qty`, `unit`,
  `unitCost`, `source`, `approval`, `notes`.
- **Equipment** — `id`, `code`, `name`, `category`, `ownership`, `total`, `available`,
  `assigned`, `condition`, `maintenanceNote`, `ratePerDay`, `vendor`, `purchasedOn`, `notes`,
  `allocations[]` (`tournament`, `qty`, `from`, `to`).
- **Vendor** — `id`, `name`, `contactPerson`, `phone`, `email`, `category`,
  `rateDescription`, `outstandingPayable`, `gstin`, `address`.
- **TeamMember** — `id`, `name`, `phone`, `email`, `role`, `skill`, `dailyRate`,
  `availability`, `assignedTournament`.
- **BudgetLine** — `id`, `category`, `description`, `qty`, `unitCost`, `vendor`.
  Budgets are stored as `Record<tournamentId, BudgetLine[]>`; no budget header/revision entity.
- **Quotation** — `id`, `number`, `version`, `tournamentId`, `tournamentName`, `client`,
  `date`, `validUntil`, `status`, `lineItems[]` (`description`, `qty`, `rate`), `discount`,
  `taxPercent`, `terms`, `notes`, `revisions[]`.
- **Invoice** — `id`, `number`, `tournamentId`, `tournamentName`, `billedParty`, `partyType`,
  `invoiceDate`, `dueDate`, `amount`, `paid`, `status`, `lineItems[]`, `notes`, `followUps[]`.
- **Payment** — `id`, `code`, `date`, `payer`, `tournamentId`, `tournamentName`, `invoiceId`,
  `invoiceNumber`, `method`, `reference`, `amount`, `note`.
- **ExecutionTask** — `id`, `tournamentId`, `phase`, `label`, `completed`.
- **ExtraService** — `id`, `tournamentId`, `description`, `amount`, `requestedBy`,
  `status` (`Ready to invoice` / `Invoiced`).
- **FollowUp** — `id`, `date`, `note`, `by` (stored separately per invoice).
- **TimelineEvent / TournamentTask / TournamentDocument** — presentation helpers embedded in
  `Tournament`; documents hold only `name/date/size` metadata, no file payload.

Enums: `SportType`, `TournamentStatus`, `EnquiryStatus`, `ApprovalStatus`,
`RequirementSource`, `EquipmentOwnership`, `EquipmentCondition`, `TeamAvailability`,
`QuotationStatus`, `InvoiceStatus`, `PaymentStatus`, `ClientType`, `PaymentMethod`,
`BudgetCategory`, `RequirementCategory`.

---

## 6. Screen-by-screen audit

### 6.1 Dashboard

- **Reads:** tournaments, invoices, payments, `monthlyFinance`, `monthlyTournaments`,
  `paymentCollection`, `activityFeed`, quick actions.
- **KPI cards:** Total Tournaments, Active Tournaments, Total Revenue, Total Expenses,
  Pending Payments, Actual Profit; collection strip (Collected / Due / Overdue).
- **Charts:** revenue vs actual expenses (bar/line), monthly tournament volume,
  payment collection, recent & active tournaments table.
- **Actions:** quick-action links to enquiries/tournaments/quotations/payments.
- **Filters:** none (fixed demo period).
- **States:** route-level `loading.tsx`; empty-state handling in cards/tables.
- **API need:** `GET /dashboard/overview`, `GET /dashboard/recent-activities`,
  chart series in the overview payload (or dedicated endpoints).

### 6.2 Enquiries

- **Fields:** tournament name, organizer, contact person, phone, email, sport, event date,
  city, expected services (form input is a delimited string converted to `string[]`),
  estimated budget, notes; derived `status`, `createdAt`.
- **Actions:** create drawer (validated), inspect drawer, convert to tournament, update status /
  edit via `updateEnquiry`, search, status + sport filters, client-side pagination.
- **Validation:** `enquirySchema` (Indian phone regex, email, min budget ₹1,000, notes ≤ 500).
- **States:** table loading/empty, drawer submit state, conversion confirmation.
- **API need:** list/create/detail/patch, notes, follow-ups, `POST /enquiries/:id/convert`.
  Conversion must be idempotent and preserve the enquiry.

### 6.3 Tournament list

- **Fields:** code, name, sport, organizer, city, dates, matches, project value, received,
  outstanding, status, payment status, progress.
- **Actions:** open detail, create, table/grid toggle, search, sport + status filters,
  client-side pagination; summary stats.
- **Validation:** none on list.
- **API need:** paginated `GET /tournaments` with search/filter/sort; delete/archive.

### 6.4 Create tournament

- **Fields:** name, sport, organizer, contact person, phone, email, billing address, venue,
  city, start/end date, matches, grounds, expected audience, format, schedule, special
  instructions, payment terms, expected budget (→ `estimatedCost`), negotiated price
  (→ `projectValue`).
- **Validation:** `tournamentSchema`; end date ≥ start date; non-negative money.
- **Actions:** create → store adds tournament, sets status Planning, navigates to list/detail;
  cancel.
- **API need:** `POST /tournaments` (creates/resolves Party, default status, initial code).
  Organizer is free text today; see decision D-3.

### 6.5 Tournament detail

- **Tabs (actual):** overview, requirements, equipment, budget, quotations, execution,
  invoices, payments, expenses, documents.
- **Overview:** financial summary (project value, estimated cost, actual expenses, received,
  outstanding, actual profit), timeline, tasks, metadata.
- **Other tabs:** filtered lists from the store plus deep links to module screens.
- **Expenses tab:** derived “indicative allocation” from the budget baseline — **not real
  expense records**. This is a functional gap versus the backend requirement.
- **Documents tab:** attach control stores only file name/date/size in the demo store.
- **Actions:** edit drawer (`updateTournament`), toggle tasks, attach document, cross-links.
- **API need:** `GET /tournaments/:id` aggregate (or per-tab endpoints), documents/attachments,
  execution tasks, expenses.

### 6.6 Technical requirements planner

- **Fields:** category (A–H), item, specifications, qty, unit, unit cost, source
  (Owned/Rented/External), approval (Pending/Approved/Rejected), notes.
- **Actions:** tournament selector, add/edit/delete line, save draft (toast only), submit for
  approval (toast only), per-category cards + totals.
- **Validation:** `requirementSchema`.
- **API need:** requirement plans/items per tournament, revision history, approve endpoint.
  “Save draft” and “Submit” must become real endpoints; today they are UI-only.

### 6.7 Equipment inventory

- **Reads:** equipment list, allocations.
- **Fields:** code, name, category, ownership, total, available, assigned, condition,
  maintenance note, rate/day, vendor, purchased date, notes.
- **Actions:** add, edit details, allocate to tournament (qty/date range, availability check),
  search, category + ownership filters, details drawer.
- **Validation:** `equipmentSchema`; allocation checks: qty ≥ 1, available balance, end ≥ start.
- **API need:** equipment CRUD, availability, assignments; backend must derive
  available/assigned from assignments instead of trusting stored counters. Serialized assets
  and bulk quantities both need overlap protection.

### 6.8 Vendors & team

- **Vendors:** name, contact person, phone, email, category, rate description, outstanding
  payable, GSTIN, address.
- **Team:** name, phone, email, role, skill, daily rate, availability
  (Available/On Site/Assigned/Leave), assigned tournament.
- **Actions:** tabs, search per tab, add/edit drawers.
- **Validation:** `vendorSchema`, `teamMemberSchema` (Indian phone/email).
- **API need:** vendors, employees, resource assignments; payables derived from expenses.

### 6.9 Budget estimation

- **Reads:** selected tournament, budget lines, negotiated price.
- **Fields:** category, description, qty, unit cost, vendor.
- **Calculations:** line = qty × unit cost; totals by category; expected profit =
  negotiated price − estimated cost; margin.
- **Actions:** tournament selector, add/edit/delete line, save draft (toast), reset, category
  summary. The “editable sheet” is row actions + drawer, not inline cell editing.
- **Validation:** `budgetLineSchema`.
- **API need:** budget header + items, revisions, approve, export. The frontend has no budget
  revision UI; backend must still preserve approved history.

### 6.10 Quotations

- **Fields:** number, version, tournament, client, date, valid until, status, line items
  (description/qty/rate), discount, tax %, terms, notes, revision history.
- **Actions:** create drawer (dynamic line items), select, update status
  (Draft/Sent/Negotiation/Accepted/Rejected/Expired), revise (new version), download
  (“PDF” currently writes a `.txt` file), send (toast), summary totals.
- **Validation:** `quotationSchema`; discount ≤ subtotal; at least one line; tax 0–28 %.
- **API need:** CRUD, revisions, accept/reject, PDF. Never overwrite an issued version.

### 6.11 Project execution

- **Reads:** tournament selector, execution tasks grouped by phase, extra services.
- **Actions:** toggle task completion, add extra service (description/amount/requested by),
  mark extra as invoiced.
- **Validation:** `extraServiceSchema`.
- **API need:** execution plan/tasks/updates; extra services linked to invoices.

### 6.12 Invoices

- **Reads:** invoices, tournaments, accepted quotations.
- **Stats:** invoiced, collected, outstanding, overdue.
- **Fields (create):** tournament, billed party, party type (Organizer/Sponsor), invoice date,
  due date, amount, description, notes. Invoice number generated; `paid` starts at 0.
- **Actions:** create, prefill from accepted quotation, detail drawer, add follow-up note,
  status filter (Draft/Issued/Partially Paid/Paid/Overdue/Cancelled), client-type filter,
  search, CSV export. No issue/cancel/PDF buttons today.
- **Validation:** `invoiceSchema`; due date not enforced ≥ invoice date in the schema.
- **API need:** invoices with line items and tax, issue/cancel, PDF, follow-ups; `paid` must be
  derived from allocations.

### 6.13 Payments

- **Reads:** payments, open invoices, invoice balances.
- **Stats:** total cash received, posted payments, open invoices, open balance.
- **Fields:** invoice (open only), amount, date, method
  (Bank Transfer/UPI/Cash/Cheque), reference, note.
- **Actions:** record payment (validates amount ≤ outstanding), deep link
  `?action=record&invoice=<id>`, payment table, search.
- **No reversal UI** today although the copy states “Posted payments are adjusted by reversal
  only”.
- **API need:** payment + allocation transaction, reversal, list. Backend must support one
  payment across multiple invoices even though the current form selects one.

### 6.14 Pending payments

- **Stats:** total outstanding, overdue, due this week, partially paid count.
- **Table:** invoice, party/type, tournament, due date, amount, paid, balance, overdue days,
  follow-up state; row tinting by age.
- **Actions:** filters (party type, tournament, overdue bracket), search, follow-up register,
  add note modal (`followUpSchema`), CSV export, record-payment links.
- **API need:** receivables query, follow-ups, payment links.

### 6.15 Reports & analytics

- **KPI cards:** revenue invoiced, cash received, outstanding receivables, actual project
  expenses, actual profit (recognized).
- **Report types (9):** profitability, tournament revenue, tournament expense,
  estimated-vs-actual cost, organizer payment, sponsor payment, outstanding, equipment rental
  cost, monthly financial.
- **Filters:** report type, start/end date (default range anchored to Dec 2026).
- **Actions:** CSV export (client-generated), print-to-PDF via `window.print()` with
  `.print-report` isolation.
- **Calculations:** “recognized revenue” currently = non-cancelled invoice amounts; expenses =
  `tournament.actualExpenses`; profit = revenue − expenses; cash = invoice `paid`.
  This is an **unapproved recognition assumption** — see `financial-rules.md` decision D-1.
- **API need:** report endpoints with database aggregation, or fetch raw data and compute
  client-side (not recommended for totals). Server-side CSV/PDF later.

### 6.16 Settings

- **Fields:** company name, contact, accounts email, phone, GSTIN, billing address, currency,
  date format, reminder offset, overdue alerts, new-enquiry alerts, payment-posted alerts.
- **Actions:** save to `localStorage`, reset demo data with confirmation, workspace snapshot.
- **API need:** company profile/settings endpoint (single tenant now, multi-tenant later),
  user notification preferences.

### 6.17 Login

- **Current:** simulated only. Demo credential autofill (`admin@skyproductions.in` / `sky2026`),
  client-side email/password checks, then `router.push("/dashboard")`.
- **No route protection** and no session. This is the largest integration gap.
- **API need:** login, refresh, logout, me, forgot/reset/change password; route guard.

---

## 7. Shared behavior and UI conventions

- `formatINR` uses `Intl.NumberFormat("en-IN")`; “lakh” grouping (₹1,85,000) is already correct.
- Dates render via `formatDate` as `DD MMM YYYY`; `DEMO_TODAY` is fixed to 14 Dec 2026 for
  deterministic hydration, and overdue helpers use it.
- All lists currently filter/sort/paginate **client-side** through `DataTable`
  (TanStack Table); server pagination will require adapting this component without changing
  its public props where possible.
- Toasts (`sonner`) confirm most actions; destructive actions use `ConfirmDialog`.
- Loading states: route `loading.tsx` + `Skeleton`; empty states: `EmptyState`; errors:
  `app/error.tsx`.
- Accessibility: labelled inputs, `aria-label` on filters, keyboard-accessible drawers/menus.
- Responsive: sidebar becomes a drawer below `lg`; page padding/stacking at 375/768.

---

## 8. Gaps between current frontend and target system

| Area | Current state | Required work |
|---|---|---|
| Authentication | simulated login, no guard | real JWT session, middleware, `/auth/me`, logout |
| Data source | localStorage demo store | TanStack Query over REST; DB as source of truth |
| Server pagination | client-side only | paginated API + table adaptation |
| Parties | free-text organizer/contact | Party records, dedupe, contacts/addresses |
| Expenses | aggregate + derived tab | Expense module/API and real expense records |
| Invoice tax/items | single amount + description | line items, configurable tax, revisions |
| Payment allocation | one invoice per payment | allocations across invoices, reversals |
| Quotation PDF | `.txt` download | server-rendered PDF |
| Excel | none (`xlsx` not installed) | backend ExcelJS import/export |
| Attachments | metadata only | storage service + upload/download |
| Notifications | static header UI | notification records + read state |
| Reports | client computation over demo data | server aggregation + exports |
| Audit log | none | audit module + writes on financial actions |
| Roles/permissions | none | RBAC tables, guards, permission-aware UI |
| Settings | localStorage | company/settings endpoint |
| Enquiry follow-ups | notes only | follow-up scheduling API/UI |
| Budget/requirement revisions | toast only | revision persistence and approval |

---

## 9. Integration constraints discovered

1. **Hydration determinism** — the app deliberately uses a fixed demo date. Live data must not
   reintroduce server/client date drift; format dates identically on both sides.
2. **`useSearchParams` pages are wrapped in `Suspense`** — preserve this when adding query hooks.
3. **`DataTable` expects the full array** — server pagination needs a controlled mode, not a
   rewrite of every screen.
4. **Money is rupees on the client** — API will return integer paise; a single adapter in
   `lib/currency.ts` must own conversion to avoid double scaling.
5. **The store is consumed by every screen** — integration must be feature-by-feature behind
   query hooks, not a big-bang replacement, to keep the app runnable throughout.
6. **No test framework is installed** in the frontend; backend tests will use Jest/Supertest.
