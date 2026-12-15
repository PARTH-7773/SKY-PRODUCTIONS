# SKY PRODUCTIONs — Business Workflows

**Scope:** end-to-end operating model implemented by the API.
**Rule:** the owner makes commercial and approval decisions; the system records and enforces
them. Nothing here auto-negotiates, auto-approves or auto-prices.

---

## 1. Lifecycle overview

```
Enquiry → Qualification → Requirements → Budget → Quotation → Negotiation
   → Tournament Confirmed → Resource Allocation → Execution → Actual Expenses
   → Invoicing → Payment Collection → Receivables → Reports
```

Each stage produces a persistent record; later stages reference earlier ones. Nothing is
overwritten to “save space” — history is the audit trail.

---

## 2. Enquiry workflow

### States and UI mapping

| Frontend label (`EnquiryStatus`) | API enum | Meaning |
|---|---|---|
| New | `NEW` | captured, not contacted |
| Contacted | `CONTACTED` | first contact made |
| Requirements Discussion | `DISCUSSION` | services/venue/dates under discussion |
| Budget Preparation | `QUOTATION_PREPARATION` | costing underway |
| Quotation Sent | `QUOTATION_SENT` | proposal issued |
| Quotation Sent (negotiating) | `NEGOTIATION` | price/deliverables under negotiation |
| Converted | `WON` + `convertedTournamentId` | project created |
| Lost | `LOST` | opportunity closed with reason |
| — | `CANCELLED` | organizer withdrew |

The API adds `QUOTATION_SENT` so the existing UI label is preserved exactly.

### Steps

1. **Create** (`POST /enquiries`): number assigned transactionally (`ENQ-2026-001`), status
   `NEW`, optional party link by organizer name/phone/email (D-3).
2. **Qualify**: PATCH status, add notes, schedule follow-ups
   (`nextFollowUpAt` drives reminders).
3. **Plan**: requirements and budget can be prepared before conversion; they attach to the
   enquiry or the draft tournament per implementation choice. Preferred: convert first, then
   plan against the tournament so financial records have one owner.
4. **Convert** (`POST /enquiries/:id/convert`, transactional):
   - validates the enquiry is not already converted (`convertedTournamentId` unique);
   - resolves/creates the organizer Party;
   - creates the Tournament in `DRAFT` (or `PLANNING` if dates confirmed) with code;
   - copies tournament name, sport, city, event dates, expected matches, services and budget;
   - sets `WON` and stores `convertedTournamentId`;
   - keeps every note/follow-up; writes an audit entry;
   - returns the tournament reference.
   Repeat call → `409 CONFLICT` with the existing tournament id.
5. **Lost/Cancelled** requires a reason; no tournament is created. Reopening is allowed by
   permission (audited).

---

## 3. Tournament lifecycle

| Frontend status | API enum | Allowed next |
|---|---|---|
| Planning | `PLANNING` | Quotation, Confirmed, Cancelled |
| Quotation | `QUOTATION` | Confirmed, Cancelled, Postponed |
| Confirmed | `CONFIRMED` | In Progress, Postponed, Cancelled |
| In Progress | `IN_PROGRESS` | Completed, Postponed (with reason) |
| Completed | `COMPLETED` | (terminal; corrections via credit notes) |
| Postponed | `POSTPONED` | Confirmed, In Progress, Cancelled |
| Cancelled | `CANCELLED` | (terminal) |
| — | `DRAFT`, `READY` | internal API states for pre-confirmation and pre-event readiness |

Rules:

- `DRAFT`/`PLANNING`/`QUOTATION` allow edits to scope and money.
- `CONFIRMED` locks the commercial value; scope changes require a budget/quotation revision.
- `IN_PROGRESS` locks dates unless postponed with a reason.
- `COMPLETED` is set only when execution is complete and final expenses are approved.
- Cancellation is blocked (or requires finance permission + reversal plan) if payments or
  non-cancelled invoices exist.
- Status changes are audited; no hard delete.

---

## 4. Technical requirements

1. Plan created per tournament (`RequirementPlan`, version 1, `DRAFT`).
2. Owner adds items by category A–H with manual quantity, source (`OWNED`/`RENTED`/`EXTERNAL`)
   and unit cost.
3. “Save Draft” persists items; “Submit for Approval” moves the plan to `PENDING`.
4. Owner approves or rejects the whole plan (or individual items) with a note.
5. Any edit after approval creates a new **revision** (`RequirementRevision` snapshot) and
   returns the plan to `DRAFT`/`PENDING`; the approved revision stays queryable.
6. Requirements feed equipment availability and rental planning; they do not auto-reserve stock.

---

## 5. Budget estimation

1. Budget header created per tournament (version 1) with negotiated selling price.
2. Line items by category (Equipment, Rental, Manpower, Transport, Accommodation, Food,
   Technical, Other, Contingency) with qty × unit cost.
3. Totals and margin are computed by the API in paise.
4. Submit → `PENDING_APPROVAL`; owner approves → `APPROVED` and the previous approved version
   becomes `SUPERSEDED`.
5. Approved budgets are immutable; changes create a new version via `BudgetRevision`.
6. The negotiated price is commercial data and is **never** treated as recognized revenue.

---

## 6. Quotation workflow

1. Draft quotation for a tournament/client with line items, discount, tax %, validity and terms.
2. Send → `SENT` (number assigned; PDF generated).
3. Negotiation → new revision (version increments). Issued revisions are never mutated.
4. Accept → `ACCEPTED` (one accepted quotation per tournament/client at a time; accepting a new
   one supersedes the previous with an audit note) or Reject → `REJECTED`.
5. Expiry is derived from `validUntil`; a scheduled job marks `EXPIRED` and notifies.
6. Accepted quotation can prefill an invoice; line items are copied at issue time, not linked
   per-edit.

---

## 7. Resource allocation

1. After confirmation, assign equipment and crew for date windows.
2. **Equipment:**
   - serialized assets: one active assignment per window (exclusion constraint);
   - bulk: overlapping quantity sum ≤ total minus maintenance.
   - unavailable requests are rejected (409) with the available quantity.
3. **Rentals:** create rental with vendor, items and rates; actual rental expense is recorded on
   return/approval.
4. **Crew:** assignments per employee with date range, role, daily rate and payable amount;
   availability updates to `ASSIGNED`/`ON_SITE`.
5. Assignment conflicts surface before the tournament starts; the owner decides substitutions.

---

## 8. Execution

1. Plan created with phases and tasks (dispatch, setup, rehearsal, match days, teardown).
2. Tasks toggle `completed` with timestamp; progress = completed / total.
3. Updates record operational notes and issues during the event.
4. Extra services requested on site are captured with amount and requester; they become
   invoiceable items (`READY_TO_INVOICE`) and are marked `INVOICED` once billed.
5. Post-event completion requires all tasks done, expenses submitted and final invoice raised
   (warnings, not hard blocks, for the owner).

---

## 9. Expenses

1. Expense draft: tournament, category, vendor/employee, date, amount, method, reference, receipt.
2. Submit → `SUBMITTED`; owner approves/rejects.
3. Only `APPROVED` expenses count toward actual project cost and profitability.
4. Corrections: rejected drafts can be edited; approved expenses are corrected by a new
   adjustment/reversal record, never by silently changing the amount.
5. Receipts are attachments with access checks.

---

## 10. Invoicing

1. Create draft invoice per tournament/party (organizer or sponsor), with line items, discount,
   tax config and due date. Multiple invoices per tournament are allowed (milestones,
   organizer + sponsor).
2. Issue → number assigned, status `ISSUED`, totals locked, PDF available.
3. Partially paid / paid / overdue are **derived** from allocations and due date.
4. Draft edits allowed; issued invoices only change via:
   - **credit note** (negative document linked to the original),
   - **cancellation** (with reason, only if no active payments or after reversals).
5. Invoice follow-ups are stored and feed the receivables register.

---

## 11. Payments and allocations

1. Post a payment with date, method, reference, amount.
2. Allocate in the same transaction:
   - one invoice (current UI), or
   - multiple invoices (API and future UI).
3. Invariants: allocation > 0; sum ≤ payment; per-invoice allocation ≤ outstanding; no
   allocation to draft/cancelled invoices.
4. A payment can remain partially unallocated; the API exposes the unallocated balance.
5. **Reversal:** reverses the payment and its allocations, restores invoice balances, records an
   adjustment; rows are never deleted.
6. **Refund/adjustment** is a separate record; it does not edit the original payment.
7. Concurrent allocations lock invoice/payment rows; the second request sees the updated
   balance or receives `409 OVER_ALLOCATION`.

---

## 12. Receivables and follow-ups

1. Outstanding = sum of active invoice balances (issued/partial/overdue, not cancelled).
2. Buckets: not due, due this week, overdue 1–30/31–60/61–90/90+ days.
3. Follow-up notes are timestamped and attributed; due follow-ups produce in-app notifications.
4. Organizer/sponsor summaries aggregate by party without double counting allocations.
5. “Record payment” deep link carries the invoice id into the payments form.

---

## 13. Reporting and period close

1. Reports read committed records only; cancelled/credited documents are excluded.
2. Monthly/yearly reports aggregate by document date (invoices) and expense date.
3. Date filters are inclusive and timezone-stable (dates stored as date, not timestamp).
4. Profitability uses the approved recognition policy (D-1) and approved expenses only.
5. Export (CSV/XLSX/PDF) is generated from the same query as the screen to prevent drift.

---

## 14. Notifications

| Trigger | Recipient | Timing |
|---|---|---|
| Enquiry follow-up due | assigned owner | on due date |
| Quotation nearing expiry | owner | X days before `validUntil` |
| Invoice due | finance/owner | X days before due date |
| Invoice overdue | finance/owner | daily until paid |
| Tournament status change | owner/operations | immediately |
| Payment posted / reversed | finance | immediately |

In-app only until an email provider is configured. Read/unread state is per user.

---

## 15. Cancellation and postponement rules

- **Postponement:** allowed while not completed; requires new dates and a reason; assignments
  are released and re-planned; notifications sent; audit recorded.
- **Tournament cancellation:** blocked if active payments exist without a refund/reversal plan;
  invoices must be cancelled or credited; assignments released; expenses still payable must be
  approved before closing.
- **Enquiry cancellation:** requires reason; no financial impact.
- **Invoice cancellation:** only from issued/partial state with no active allocations, or after
  full reversal; reason required.
- **Quotation rejection/expiry:** no financial impact; revisions preserved.

---

## 16. Role expectations (initial)

- **Owner/Admin:** every action, including approvals, pricing, reversals, settings.
- **Operations Manager:** enquiries, tournaments, requirements, execution, resources; no
  financial posting.
- **Finance Manager:** budgets, quotations, invoices, payments, expenses, reports; cannot change
  technical requirements.
- **Project Manager:** execution and assignments; read-only finance.
- **Staff:** read-only assigned work.

Permissions are enforced by the API; the UI may hide actions but never replaces authorization.

---

## 17. Workflow decisions still required

- D-1 revenue recognition policy.
- D-2 tax/GST configuration.
- D-3 party resolution on free-text organizer entry.
- D-4 numbering formats and financial-year reset.
- D-5 dedicated Expenses screen.
- D-6 initial admin credentials / Neon direct URL.

Until D-1/D-2 are confirmed, invoices and profitability run in a clearly labelled
“policy pending” mode and no report is claimed as final.
