# SKY PRODUCTIONs — Financial Rules

**Status:** implementation rules are fixed. Two policy areas are pending owner approval:
revenue recognition (D-1) and tax (D-2). Reports must expose the chosen policy and never present
an assumption as final.

---

## 1. Money representation

- Database: `BigInt` **paise** (`₹1 = 100 paise`). Example: `₹1,85,000 → 18_500_000`.
- API: integer paise JSON numbers (`amountPaise`). Values are guarded to stay below
  `Number.MAX_SAFE_INTEGER` (9.007×10¹⁵ paise ≈ ₹90 trillion).
- Frontend: display only; converts with `toRupees(paise) = paise / 100` and
  `formatINR`. Form inputs are rupees and are converted with `toPaise(rupees)` exactly
  (`Math.round(rupees * 100)`, with a decimal-string guard to avoid `0.1 + 0.2` artefacts).
- **Never** use floating point for stored money, allocation math or report totals.
- Quantities are `Decimal(12,3)`; line amount = `round(qty × ratePaise)`.

---

## 2. Rounding policy

| Computation | Rule |
|---|---|
| Line total | `roundHalfUp(qty × unitRatePaise)` |
| Subtotal | sum of rounded line totals |
| Discount | integer paise entered by the owner |
| Taxable amount | `max(0, subtotal − discount)` |
| Tax | `roundHalfUp(taxable × taxPercent / 100)` |
| Grand total | `taxable + tax` |
| Allocation remainder | assigned to the last invoice in a deterministic order |
| Display | `Intl.NumberFormat("en-IN")`, no rounding of paise (amounts are whole rupees) |

`taxPercent` is stored as `Decimal(5,2)` (e.g. `18.00`) but the **amount** is stored in paise;
reports never recompute tax from a float at read time.

---

## 3. Terminology (never mix)

| Term | Definition | Source |
|---|---|---|
| **Estimated cost** | planned cost baseline | approved budget items |
| **Negotiated price** | agreed selling price | approved budget / accepted quotation |
| **Actual project expenses** | approved expenses + approved rental/crew costs | Expense records |
| **Invoiced revenue** | total of issued, non-cancelled invoices (minus credit notes) | Invoice |
| **Recognized revenue** | policy-based revenue (D-1) | RevenueRecognitionService |
| **Received cash** | sum of posted payments minus reversals/refunds | Payment |
| **Outstanding receivables** | Σ (invoice total − active allocations) | Invoice + Allocation |
| **Actual project profit** | recognized revenue − actual project expenses | computed |
| **Cash surplus** | received cash − cash expenses | computed separately |

The dashboard and reports must label which measure they show. “Cash received” is never labelled
profit.

---

## 4. Outstanding balance

```
invoiceTotalPaise   = subtotal − discount + tax        (credit notes negative)
activeAllocatedPaise = Σ allocations where status = ACTIVE
outstandingPaise    = max(0, invoiceTotalPaise − activeAllocatedPaise)
paidPaise           = invoiceTotalPaise − outstandingPaise
```

Derived invoice UI status:

```
if invoice.status ∈ {DRAFT, CANCELLED}: use it
else if outstanding == 0:              PAID
else if dueDate < today and outstanding > 0: OVERDUE
else if paid > 0:                      PARTIALLY_PAID
else:                                  ISSUED
```

`today` is the server’s business date in `Asia/Kolkata`; the frontend uses the API-provided
`daysOverdue` rather than recomputing against the device clock where possible.

---

## 5. Payment allocation

Invariants enforced inside one transaction:

1. `payment.amountPaise > 0`.
2. `allocation.amountPaise > 0`.
3. `Σ active allocations for a payment ≤ payment.amountPaise` (unallocated remainder allowed).
4. `allocation ≤ invoice.outstandingPaise` at lock time.
5. Invoice must be `ISSUED`, `PARTIALLY_PAID` or `OVERDUE`; never `DRAFT`/`CANCELLED`.
6. Reversed payments/allocations are excluded from every total.

Locking: `SELECT … FROM "Invoice" WHERE id = ANY($ids) FOR UPDATE` and the payment row, then
validate, then insert. Concurrent attempts serialize; the loser receives
`409 OVER_ALLOCATION` with the current balance.

**Worked example**

```
Invoice A = ₹50,000 (5,000,000 paise)
Invoice B = ₹30,000 (3,000,000 paise)
Payment   = ₹60,000 (6,000,000 paise)
Allocate A 40,000 → outstanding A 10,000
Allocate B 20,000 → outstanding B 10,000
Remaining unallocated payment = 0
```

If the same ₹60,000 is posted again against the same invoices, the API returns 409 because the
remaining balances (₹10,000 + ₹10,000) cannot absorb it.

---

## 6. Reversals, refunds, credit notes

- **Payment reversal:** sets payment `REVERSED`, allocations `REVERSED`, restores invoice
  balances, writes `PaymentAdjustment(REVERSAL)` and an audit record. No rows are deleted.
- **Refund:** `PaymentAdjustment(REFUND)` reduces received cash; it is not a negative payment.
- **Invoice cancellation:** allowed only with no active allocations, or after reversal; status
  `CANCELLED`, reason required; excluded from revenue and receivables.
- **Credit note:** a separate `Invoice` document with `documentType = CREDIT_NOTE` and
  `parentInvoiceId`; reduces recognized/invoiced revenue and can be allocated like a negative
  invoice only through finance-approved workflows (not silently netted).
- **Write-off:** `PaymentAdjustment(WRITE_OFF)` with permission; reported separately from cash.

---

## 7. Profitability and cash flow

```
Actual project profit = recognized revenue − approved actual expenses
Cash surplus          = received cash − cash-paid expenses
```

These are different reports. A project can be profitable on accrual while cash-negative.

- Only `APPROVED` expenses count; drafts and rejected rows never affect profit.
- Equipment owned by the company is not an expense at assignment time; depreciation/purchase
  accounting is out of scope unless the owner adds it later.
- Rental costs, crew payables, transport, accommodation and food are expenses when approved.
- Credit notes reduce revenue; reversals do not change revenue (they change cash).

---

## 8. Revenue recognition (D-1 — pending approval)

Options presented to the owner:

| Option | Policy | Effect |
|---|---|---|
| **A. Invoice-issued accrual (recommended default)** | recognise invoice total when `ISSUED`, excluding cancelled/credit notes | matches current UI’s “revenue invoiced” |
| B. Milestone | recognise a configured % on milestones (advance, event start, completion) | requires milestone config |
| C. Cash basis | recognise only allocated payments | conflates revenue with collection |
| D. Completion | recognise on tournament `COMPLETED` | delays revenue until close |

Until D-1 is approved:

- reports show “Revenue invoiced (policy pending)”;
- profitability is labelled provisional;
- `RevenueRecognitionService` implements Option A behind a setting, so switching later is a
  configuration change with a documented restatement, not a code rewrite.

The frontend currently equates non-cancelled invoice amounts with “recognized revenue”. That
assumption is now explicit and must not be presented as audited profit.

---

## 9. Tax (D-2 — pending approval)

Configurable, no hardcoded assumptions:

- `CompanySettings.taxEnabled`, `defaultTaxPercent`, `TaxRate[]`.
- Invoice/quotation store `taxPercent` and `taxAmountPaise` per document; line-level tax is
  optional.
- Decision required: GST applicable (yes/no), rates (0/5/12/18/28), inclusive vs exclusive,
  place of supply (intra-state CGST+SGST vs inter-state IGST), TDS/TCS handling, HSN/SAC.
- The PDF shows the configured breakdown only; no legal/tax identifiers are invented.
- If tax is disabled, totals equal the taxable amount and the UI/PDF omit tax rows.

---

## 10. Estimated vs actual

- Budget baseline = sum of approved budget items.
- Actual = sum of approved expenses (+ approved rental/crew costs if recorded as expenses).
- Variance = actual − baseline; positive is over budget.
- Variance % = `variance / baseline × 100` (0 baseline → “n/a”, never divide by zero).
- Reports show both estimated and actual; neither overwrites the other.

---

## 11. Quotation math

```
subtotal = Σ round(qty × ratePaise)
taxable  = max(0, subtotal − discountPaise)
tax      = roundHalfUp(taxable × taxPercent / 100)
total    = taxable + tax
```

Revisions snapshot all amounts. Acceptance copies the accepted revision’s items into an invoice
draft; later quotation edits never mutate an issued invoice.

---

## 12. Budget math

```
estimatedCost = Σ round(qty × unitCostPaise)
expectedProfit = negotiatedPricePaise − estimatedCost
expectedMargin = negotiatedPrice > 0 ? expectedProfit / negotiatedPrice × 100 : 0
```

These are estimates. Actual profit uses actual expenses and recognized revenue (section 7).

---

## 13. Aggregation rules (reports)

To avoid double counting:

1. Aggregate child rows (invoice items, allocations, expenses) **before** joining to parents, or
   use correlated subqueries.
2. Payments join invoices only through allocations; a payment spanning two invoices must not
   multiply invoice totals.
3. Exclude `CANCELLED` invoices, `REVERSED` payments and `REVERSED` allocations everywhere.
4. Credit notes are separate documents; subtract once, never per allocation.
5. Date filters use document dates: invoices by `invoiceDate`, expenses by `expenseDate`,
   payments by `date`; the report returns the date basis in its metadata.
6. Currency is INR; no exchange conversion.
7. Totals are computed in SQL/paise, then formatted once at the edge.

---

## 14. Current frontend behaviour to correct during integration

| Current client logic | Required behaviour |
|---|---|
| `invoice.paid` editable/stored | derived from active allocations |
| `invoiceOutstanding = amount − paid` | API-provided `outstandingPaise` |
| payment form allows one invoice only | API supports split allocations; UI can stay single until extended |
| “recognized revenue” = all non-cancelled invoices | policy-driven recognition (D-1) |
| tournament profit = `projectValue − actualExpenses` | recognized revenue − approved expenses |
| `received` stored on tournament | sum of posted allocations |
| quotation totals rounded with JS float | integer paise math on server |
| reports toggle monthly rows using stored demo series | server aggregation by real dates |
| payment “reversal only” copy without reversal action | add reversal action or remove the claim |

---

## 15. Edge cases and required handling

- Zero-value budget/quotation/invoice → rejected (minimum ₹1 for invoices/payments).
- Discount greater than subtotal → clamp to subtotal, warn, never negative revenue.
- Duplicate payment reference → `409 DUPLICATE_REFERENCE` (uniqueness configurable per party).
- Allocation to an invoice from a different party → rejected unless finance override permission.
- Payment in a closed accounting period → allowed but flagged (no period-close module yet).
- Currency mismatch impossible (single currency enforced in settings).
- Rounding remainder across split allocations → assign to the last allocation deterministically.
- Timezone: business date is IST; API returns `daysOverdue` so devices in other zones agree.

---

## 16. Test matrix (detail in `testing-plan.md`)

Full payment, partial payment, multiple payments/one invoice, one payment/many invoices,
over-allocation, reversal, refund, invoice cancellation, credit note, organizer + sponsor
invoices, expense approval/correction, quotation revision, extra service after confirmation,
postponed/cancelled tournaments, concurrent allocation attempts, and report totals reconciling
with invoice/payment screens to the paise.
