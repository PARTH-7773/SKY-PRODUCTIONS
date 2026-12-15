# SKY PRODUCTIONs — Database Design (Neon PostgreSQL + Prisma)

**Database:** Neon Serverless PostgreSQL
**Identifiers:** UUID v4 (`@default(uuid())` / `gen_random_uuid()`)
**Money:** `BigInt` **paise** in every monetary column (`amountPaise`, `totalPaise`, …)
**Quantities:** `Decimal(12,3)` (supports fractional days/units)
**Timestamps:** `createdAt`, `updatedAt` on every table; `deletedAt` only on soft-deletable masters
**Audit:** `createdById` / `updatedById` on financial documents

---

## 1. Design principles

1. **Derive, don’t duplicate.** Outstanding, received cash, actual expenses and profit are
   computed from allocations/expenses — not stored as editable columns.
2. **History is immutable.** Issued quotations and invoices are never overwritten; revisions and
   credit notes create new rows.
3. **Money never uses floating point.** Percentages are applied with an explicit rounding policy
   in `MoneyService` and persisted in paise.
4. **No silent deletes** for posted financial records; use status/reversal rows.
5. **Concurrency safety** for payment allocation via row locks and transactional validation.
6. **Configurable tax.** Tax rates and document numbering come from settings tables, not code.

---

## 2. Enums

```
UserStatus            ACTIVE | INACTIVE | SUSPENDED
PartyCategory         ORGANIZER | SPONSOR | VENDOR | OTHER
SportType             CRICKET | BOX_CRICKET | PICKLEBALL | OTHER
EnquiryStatus         NEW | CONTACTED | DISCUSSION | QUOTATION_PREPARATION |
                      QUOTATION_SENT | NEGOTIATION | WON | LOST | CANCELLED
TournamentStatus      DRAFT | QUOTATION | CONFIRMED | PLANNING | READY |
                      IN_PROGRESS | COMPLETED | POSTPONED | CANCELLED
ApprovalStatus        PENDING | APPROVED | REJECTED
RequirementSource     OWNED | RENTED | EXTERNAL
EquipmentOwnership    COMPANY_OWNED | RENTED
EquipmentCondition    GOOD | FAIR | MAINTENANCE | DAMAGED | RETIRED
AssignmentStatus      PLANNED | ACTIVE | RETURNED | CANCELLED
TeamAvailability      AVAILABLE | ON_SITE | ASSIGNED | LEAVE
BudgetStatus          DRAFT | PENDING_APPROVAL | APPROVED | SUPERSEDED
QuotationStatus       DRAFT | SENT | NEGOTIATION | ACCEPTED | REJECTED | EXPIRED
InvoiceStatus         DRAFT | ISSUED | PARTIALLY_PAID | PAID | OVERDUE | CANCELLED
InvoiceDocumentType   INVOICE | CREDIT_NOTE
ClientType            ORGANIZER | SPONSOR | OTHER
ExpenseStatus         DRAFT | SUBMITTED | APPROVED | REJECTED | CANCELLED
PaymentStatus         POSTED | REVERSED
PaymentMethod         BANK_TRANSFER | UPI | CASH | CHEQUE | OTHER
AllocationStatus      ACTIVE | REVERSED
AdjustmentType        REFUND | REVERSAL | BANK_CHARGE | WRITE_OFF
NotificationType      ENQUIRY_FOLLOW_UP | QUOTATION_EXPIRY | INVOICE_DUE |
                      PAYMENT_OVERDUE | TOURNAMENT_STATUS | SYSTEM
```

> Display strings in the frontend (`"In Progress"`, `"Partially Paid"`, …) map to these enums in
> the frontend adapter layer so the UI labels do not change.

---

## 3. Auth & users

| Model | Key fields | Constraints / notes |
|---|---|---|
| `User` | id, email, passwordHash, name, phone, status, lastLoginAt, `deletedAt` | email unique (case-insensitive via lower index) |
| `Role` | id, name, description, isSystem | name unique; seeded Owner/Admin |
| `Permission` | id, code, description, group | code unique (`invoice:issue`) |
| `UserRole` | userId, roleId | composite PK |
| `RolePermission` | roleId, permissionId | composite PK |
| `RefreshToken` | id, userId, tokenHash, familyId, expiresAt, revokedAt, replacedById, ip, userAgent | tokenHash unique; index familyId |
| `PasswordResetToken` | id, userId, tokenHash, expiresAt, usedAt | tokenHash unique |
| `AuditLog` | id, userId?, action, entityType, entityId, before Json?, after Json?, ip, userAgent, createdAt | indexes on (entityType, entityId), createdAt |

`before`/`after` never contain passwords, tokens or full card/bank secrets.

---

## 4. Parties & contacts

| Model | Key fields | Constraints |
|---|---|---|
| `Party` | id, name, category, gstin?, pan?, email?, phone?, notes, isActive, deletedAt | lower(name)+category lookup index; GSTIN unique where not null (partial) |
| `PartyContact` | id, partyId, name, role, phone, email, isPrimary | one primary per party (app-enforced) |
| `PartyAddress` | id, partyId, label, line1, line2, city, state, postalCode, country, isBilling | — |

Organizer and sponsor records are Parties. Vendors link to a Party rather than duplicating
contact data (see `Vendor.partyId`).

---

## 5. Enquiries

| Model | Key fields | Constraints |
|---|---|---|
| `Enquiry` | id, number, partyId?, tournamentName, contactName, phone, email, sport, city, eventStartDate, eventEndDate, expectedMatches, estimatedBudgetPaise, source, description, status, nextFollowUpAt, lostReason, convertedTournamentId?, createdById | number unique; convertedTournamentId unique (one tournament per enquiry) |
| `EnquiryNote` | id, enquiryId, body, authorId, createdAt | — |
| `EnquiryFollowUp` | id, enquiryId, dueAt, completedAt, channel, note, createdById | index (dueAt, completedAt) |
| `EnquiryService` | id, enquiryId, serviceId?, label | snapshot label when service catalog entry is absent |

Conversion is a single transaction: create Party/Tournament, set `convertedTournamentId`, keep
the enquiry and all notes/follow-ups. A second call returns 409.

---

## 6. Tournaments

| Model | Key fields | Constraints |
|---|---|---|
| `Tournament` | id, code, name, sport, organizerPartyId, primaryContactId?, status, venue, city, startDate, endDate, matches, actualMatches, grounds, expectedAudience, format, schedule, specialInstructions, paymentTerms, projectValuePaise, estimatedCostPaise, sourceEnquiryId?, description, createdById, deletedAt | code unique; sourceEnquiryId unique; indexes (status, startDate), organizerPartyId |
| `TournamentMatch` | id, tournamentId, matchNo, homeTeam, awayTeam, scheduledAt, venue, status, notes | unique (tournamentId, matchNo) |
| `TournamentSponsor` | id, tournamentId, partyId, package?, amountPaise?, notes | unique (tournamentId, partyId) |
| `TournamentContact` | id, tournamentId, name, role, phone, email | — |

`actualExpenses` and `received` are **not columns**; they are aggregates over approved expenses
and active payment allocations. `progress` is derived from execution tasks.

---

## 7. Services & requirements

| Model | Key fields | Constraints |
|---|---|---|
| `ServiceCategory` | id, code, name, sortOrder, isActive | code unique |
| `Service` | id, categoryId, code, name, description, defaultUnit, defaultRatePaise, isActive | code unique |
| `RequirementPlan` | id, tournamentId, status, version, notes, approvedById, approvedAt | one current plan per tournament (unique tournamentId) |
| `RequirementItem` | id, planId, category, serviceId?, equipmentId?, item, specifications, qty, unit, unitCostPaise, source, approval, notes, sortOrder | index planId |
| `RequirementRevision` | id, planId, version, snapshot Json, summary, createdById | unique (planId, version) |

Category values mirror the frontend A–H groups. Approval is manual (owner).

---

## 8. Equipment, assets, assignments, maintenance

| Model | Key fields | Constraints |
|---|---|---|
| `EquipmentCategory` | id, name, description | name unique |
| `Equipment` | id, code, name, categoryId, brand?, model?, ownership, totalQty, purchasePricePaise?, purchasedOn?, condition, ratePerDayPaise?, vendorId?, notes, isActive, deletedAt | code unique; check totalQty > 0 |
| `EquipmentAsset` | id, equipmentId, serialNumber, condition, status, notes | serialNumber unique |
| `EquipmentAssignment` | id, equipmentId, assetId?, tournamentId, quantity, fromDate, toDate, status, returnedAt?, notes, createdById | indexes (equipmentId, fromDate, toDate), tournamentId |
| `EquipmentMaintenance` | id, equipmentId, assetId?, status, startedAt, completedAt?, description, costPaise, vendorId? | — |

**Availability:**
- serialized: no overlapping assignment for the same `assetId`;
- bulk: sum of overlapping quantities ≤ `totalQty − maintenance-held quantity`.

PostgreSQL exclusion constraints (`tstzrange`, `btree_gist`) will be added in a raw SQL migration
for serializer assets; bulk checks run inside the transaction with `FOR UPDATE` on the equipment
row.

---

## 9. Rentals, vendors, employees, assignments

| Model | Key fields | Constraints |
|---|---|---|
| `Rental` | id, code, vendorId, tournamentId?, startDate, endDate, deliveryChargePaise, additionalChargePaise, status, notes, actualExpensePaise?, createdById | code unique |
| `RentalItem` | id, rentalId, equipmentId, description, qty, ratePerDayPaise, days, lineTotalPaise | — |
| `Vendor` | id, partyId, category?, rateDescription, isActive | partyId unique |
| `VendorService` | id, vendorId, serviceId, rateDescription | unique (vendorId, serviceId) |
| `Employee` | id, code, name, phone, email, role, skill, dailyRatePaise, availability, isActive, deletedAt | code unique |
| `TeamAssignment` | id, employeeId, tournamentId, role, startDate, endDate, dailyRatePaise, payablePaise, paymentStatus, notes | index (employeeId, startDate, endDate) |
| `ResourceAssignment` | id, tournamentId, equipmentId?, employeeId?, type, quantity, fromDate, toDate, notes | exactly one of equipmentId/employeeId |

One Employee/Equipment record is reused across tournaments; assignments carry the window.

---

## 10. Budgets & quotations

| Model | Key fields | Constraints |
|---|---|---|
| `Budget` | id, tournamentId, version, status, negotiatedPricePaise, notes, approvedById, approvedAt, createdById | unique (tournamentId, version); one APPROVED per tournament |
| `BudgetItem` | id, budgetId, category, description, qty, unit, unitCostPaise, vendorId?, notes, sortOrder | — |
| `BudgetRevision` | id, budgetId, version, snapshot Json, summary, createdById | unique (budgetId, version) |
| `Quotation` | id, number, tournamentId, clientPartyId?, clientName, status, currentVersion, createdById | number unique |
| `QuotationRevision` | id, quotationId, version, date, validUntil, discountPaise, taxPercent, subtotalPaise, taxAmountPaise, totalPaise, terms, notes, status, createdById | unique (quotationId, version) |
| `QuotationItem` | id, revisionId, description, qty, ratePaise, lineTotalPaise, sortOrder | — |

Acceptance/rejection is recorded on both the revision and the quotation; revisions are never
mutated after being marked SENT. Frontend “Discount” and “Tax %” map to `discountPaise` and
`taxPercent` (rate stored, amount computed).

---

## 11. Execution

| Model | Key fields | Constraints |
|---|---|---|
| `ProjectExecution` | id, tournamentId, status, plannedStart, plannedEnd, actualStart, actualEnd, notes | tournamentId unique |
| `ExecutionTask` | id, executionId, phase, label, completed, completedAt?, sortOrder, notes | — |
| `ExecutionUpdate` | id, executionId, body, authorId, createdAt | — |
| `ExecutionResource` | id, executionId, type, equipmentId?, employeeId?, quantity, notes | — |
| `ExtraService` | id, tournamentId, description, amountPaise, requestedBy, status, invoiceId?, createdAt | status READY_TO_INVOICE / INVOICED |

---

## 12. Expenses

| Model | Key fields | Constraints |
|---|---|---|
| `ExpenseCategory` | id, name, isActive | name unique |
| `Expense` | id, code, tournamentId, categoryId, vendorId?, employeeId?, description, expenseDate, amountPaise, paymentMethod, reference, notes, status, approvedById, approvedAt, createdById | code unique; index (tournamentId, expenseDate), status |
| `ExpenseAttachment` | expenseId, attachmentId | composite PK |

Only **APPROVED** expenses count toward actual project cost. Drafts are editable; approved rows
are corrected by reversal/new record, not silent edits.

---

## 13. Invoices, payments, allocations

| Model | Key fields | Constraints |
|---|---|---|
| `Invoice` | id, number, documentType, parentInvoiceId?, tournamentId, partyId, partyType, invoiceDate, dueDate, status, subtotalPaise, discountPaise, taxPercent, taxAmountPaise, totalPaise, notes, issuedAt?, cancelledAt?, cancelReason?, createdById | number unique; indexes (status, dueDate), tournamentId, partyId |
| `InvoiceItem` | id, invoiceId, description, qty, unit, ratePaise, taxRate?, lineTotalPaise, sortOrder | — |
| `InvoiceRevision` | id, invoiceId, version, snapshot Json, reason, createdById | unique (invoiceId, version) |
| `InvoiceFollowUp` | id, invoiceId, note, dueAt?, createdById, createdAt | index (invoiceId, createdAt) |
| `Payment` | id, code, partyId, tournamentId?, date, method, reference, amountPaise, notes, status, reversedAt?, reversalOfId?, createdById | code unique; index (date), partyId; reference unique per party/year (configurable) |
| `PaymentAllocation` | id, paymentId, invoiceId, amountPaise, status, reversedAt?, createdById | indexes paymentId, invoiceId |
| `PaymentAdjustment` | id, paymentId, type, amountPaise, reason, createdById, createdAt | — |
| `ReceivableFollowUp` | id, invoiceId, note, dueAt?, completedAt?, createdById, createdAt | — |

`Invoice.status` for PARTIALLY_PAID/PAID/OVERDUE is **derived** on read from active allocations
and due date; the stored status is the lifecycle state (DRAFT, ISSUED, CANCELLED). The mapping
layer combines them so the UI keeps its six labels.

**Allocation invariants (enforced in a transaction):**
1. `amountPaise > 0`.
2. Sum of active allocations for a payment ≤ `Payment.amountPaise`.
3. Active allocations for an invoice ≤ invoice `totalPaise` (credit notes excluded).
4. No allocation against DRAFT or CANCELLED invoices.
5. Reversal sets allocation/payment status; rows are never deleted.

A raw SQL `CHECK (amount_paise > 0)` is added by migration. Over-allocation under concurrency is
prevented by `SELECT … FOR UPDATE` on the invoice and payment rows before validation.

---

## 14. Settings, numbering, notifications, attachments

| Model | Key fields | Constraints |
|---|---|---|
| `CompanySettings` | id, companyName, legalName?, contactPerson, email, phone, gstin?, pan?, address, currency, dateFormat, invoiceTerms?, quotationTerms?, bankDetails Json?, logoAttachmentId?, reminderDays, notifyOverdue, notifyNewEnquiries, notifyPaymentPosted, taxEnabled, defaultTaxPercent | singleton row |
| `TaxRate` | id, name, percent, isDefault, isActive | percent 0–100 |
| `DocumentSequence` | id, type, financialYear, prefix, nextNumber | unique (type, financialYear) |
| `Notification` | id, userId, type, title, body, entityType?, entityId?, readAt?, createdAt | index (userId, readAt) |
| `Attachment` | id, entityType, entityId, fileName, mimeType, sizeBytes, storageKey, uploadedById, createdAt | index (entityType, entityId) |

`DocumentSequence` is updated with `UPDATE … RETURNING` inside the same transaction as the
document insert.

---

## 15. Index & constraint summary

- Unique: `User.email`, `Role.name`, `Permission.code`, `Tournament.code`,
  `Enquiry.number`, `Quotation.number`, `Invoice.number`, `Payment.code`, `Equipment.code`,
  `Employee.code`, `Rental.code`, `RefreshToken.tokenHash`.
- Partial unique: `Party.gstin` where not null; `Enquiry.convertedTournamentId` where not null.
- Composite: `(quotationId, version)`, `(budgetId, version)`, `(planId, version)`,
  `(tournamentId, matchNo)`, `(type, financialYear)`.
- Performance: status/date composites on Enquiry, Tournament, Invoice, Payment, Expense;
  `(entityType, entityId)` on Audit and Attachment.
- Check constraints via SQL migration: non-negative money, positive quantities, date ranges.
- Full-text search (later, optional): PostgreSQL `tsvector` on tournament/party names; initial
  search uses `ILIKE` with trigram indexes (`pg_trgm`) if volume requires it.

---

## 16. Core ERD (simplified)

```mermaid
erDiagram
  PARTY ||--o{ CONTACT : has
  PARTY ||--o{ TOURNAMENT : organizes
  ENQUIRY }o--|| PARTY : from
  ENQUIRY |o--o| TOURNAMENT : converts_to
  TOURNAMENT ||--o{ REQUIREMENT_PLAN : has
  TOURNAMENT ||--o{ BUDGET : has
  TOURNAMENT ||--o{ QUOTATION : has
  TOURNAMENT ||--o{ INVOICE : billed_by
  TOURNAMENT ||--o{ EXPENSE : incurs
  TOURNAMENT ||--o{ EQUIPMENT_ASSIGNMENT : uses
  TOURNAMENT ||--o{ TEAM_ASSIGNMENT : staffs
  QUOTATION ||--o{ QUOTATION_REVISION : versions
  QUOTATION_REVISION ||--o{ QUOTATION_ITEM : contains
  INVOICE ||--o{ INVOICE_ITEM : contains
  INVOICE ||--o{ PAYMENT_ALLOCATION : receives
  PAYMENT ||--o{ PAYMENT_ALLOCATION : allocates
  PAYMENT ||--o{ PAYMENT_ADJUSTMENT : adjusts
  USER ||--o{ REFRESH_TOKEN : owns
  USER ||--o{ AUDIT_LOG : performs
```

---

## 17. Decisions still required from the owner

| ID | Decision | Impact |
|---|---|---|
| **D-1** | Revenue recognition policy (invoice-issued accrual vs milestone/percentage-of-completion vs cash) | profitability and dashboard reports |
| **D-2** | Tax configuration (GST applicable? rates, inclusive/exclusive, place of supply, TDS) | invoices, quotations, PDFs |
| **D-3** | Party creation from free-text organizer fields (auto-match/upsert vs explicit party picker) | duplicate prevention |
| **D-4** | Document number formats and financial-year reset | numbering service |
| **D-5** | Dedicated Expenses screen vs keep aggregate-only tab | frontend scope |
| **D-6** | Initial admin credentials + Neon direct URL | seed + migrations |

Money transport has been decided: JSON carries integer **paise numbers** (safe below
2^53); the frontend adapter divides by 100 exactly for display.
