"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/providers/demo-store";
import { formResolver, paymentSchema, type PaymentFormValues } from "@/lib/validation";
import { invoiceOutstanding, openInvoices, paymentTotals } from "@/lib/selectors";
import { formatINR } from "@/lib/currency";
import { formatDate, todayInputValue } from "@/lib/dates";
import { PageHeader } from "@/components/shared/page-header";
import { SearchInput } from "@/components/shared/search-input";
import { FormField } from "@/components/shared/form-field";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function PaymentsPage() {
  const searchParams = useSearchParams();
  const { data, recordPayment } = useDemoStore();
  const [search, setSearch] = useState("");
  const panelRef = useRef<HTMLDivElement>(null);

  const pendingInvoices = useMemo(() => openInvoices(data.invoices), [data.invoices]);
  const firstInvoice = pendingInvoices[0];

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<PaymentFormValues>({
    resolver: formResolver(paymentSchema),
    defaultValues: {
      invoiceId: firstInvoice?.id ?? "",
      amount: firstInvoice ? invoiceOutstanding(firstInvoice) : 0,
      date: todayInputValue(),
      method: "Bank Transfer",
      reference: "",
      note: "",
    },
  });

  const selectedInvoiceId = watch("invoiceId");
  const selectedInvoice = data.invoices.find((invoice) => invoice.id === selectedInvoiceId);

  useEffect(() => {
    const invoiceId = searchParams.get("invoice");
    if (invoiceId) {
      const invoice = data.invoices.find((item) => item.id === invoiceId);
      if (invoice) {
        reset({
          invoiceId: invoice.id,
          amount: invoiceOutstanding(invoice),
          date: todayInputValue(),
          method: "Bank Transfer",
          reference: "",
          note: "",
        });
      }
    }
    if (searchParams.get("action") === "record") {
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      panelRef.current?.focus();
    }
    // Deep links should prefill once per navigation, not on every store update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    const invoice = data.invoices.find((item) => item.id === selectedInvoiceId);
    if (invoice) setValue("amount", invoiceOutstanding(invoice));
    // The amount should default to the newly selected invoice's open balance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedInvoiceId]);

  const payments = useMemo(() => {
    const query = search.trim().toLowerCase();
    const sorted = [...data.payments].sort((a, b) => b.date.localeCompare(a.date));
    if (!query) return sorted;
    return sorted.filter((payment) =>
      `${payment.code} ${payment.payer} ${payment.invoiceNumber} ${payment.reference} ${payment.method} ${payment.tournamentName}`
        .toLowerCase()
        .includes(query),
    );
  }, [data.payments, search]);

  const totals = paymentTotals(data.payments);
  const openTotal = pendingInvoices.reduce((total, invoice) => total + invoiceOutstanding(invoice), 0);

  const submit = (values: PaymentFormValues) => {
    const invoice = data.invoices.find((item) => item.id === values.invoiceId);
    if (!invoice) {
      toast.error("Select an invoice to allocate this payment");
      return;
    }
    const outstanding = invoiceOutstanding(invoice);
    if (values.amount > outstanding) {
      toast.error("Payment exceeds the outstanding balance", {
        description: `${invoice.number} has ${formatINR(outstanding)} outstanding.`,
      });
      return;
    }
    const payment = recordPayment({
      invoiceId: values.invoiceId,
      amount: values.amount,
      date: values.date,
      method: values.method,
      reference: values.reference,
      note: values.note ?? "",
    });
    toast.success("Payment posted and allocated", {
      description: `${payment.code} — ${formatINR(payment.amount)} against ${invoice.number}.`,
    });
    const next = openInvoices(data.invoices).find((item) => item.id !== invoice.id);
    reset({
      invoiceId: next?.id ?? "",
      amount: next ? invoiceOutstanding(next) : 0,
      date: todayInputValue(),
      method: "Bank Transfer",
      reference: "",
      note: "",
    });
  };

  return (
    <>
      <PageHeader
        title="Payment Management & Allocation"
        description="Post received payments against open invoices. Posted payments are adjusted by reversal only."
        actions={
          <Button
            onClick={() => {
              panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
              panelRef.current?.focus();
            }}
          >
            Record New Payment
          </Button>
        }
      />

      <section aria-label="Payment summary" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Cash Received" value={formatINR(totals.total)} tone="success" />
        <StatCard label="Posted Payments" value={totals.count} />
        <StatCard label="Open Invoices" value={pendingInvoices.length} tone="warning" />
        <StatCard label="Open Balance" value={formatINR(openTotal)} tone="danger" emphasis={openTotal > 0} />
      </section>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <Card className="overflow-hidden xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Posted Payments Ledger</CardTitle>
              <p className="mt-0.5 text-body-sm text-on-surface-subtle">Posted payments use reversals/adjustments only</p>
            </div>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search payments..."
              className="w-full sm:w-60"
              label="Search payments"
            />
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Payment ID</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Payer & Invoice</TableHead>
                <TableHead>Method / Ref</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-body-sm text-on-surface-subtle">
                    <Search className="mx-auto mb-2 h-5 w-5" aria-hidden="true" />
                    No payments match “{search}”.
                  </TableCell>
                </TableRow>
              ) : (
                payments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="font-mono text-mono-sm text-on-surface-muted">{payment.code}</TableCell>
                    <TableCell className="whitespace-nowrap text-body-sm text-on-surface-muted">{formatDate(payment.date)}</TableCell>
                    <TableCell>
                      <p className="font-title text-title-sm text-on-surface">{payment.payer}</p>
                      <p className="font-mono text-mono-sm text-on-surface-subtle">{payment.invoiceNumber}</p>
                    </TableCell>
                    <TableCell className="text-body-sm text-on-surface">
                      {payment.method} • {payment.reference}
                    </TableCell>
                    <TableCell className="text-right font-title text-title-sm tabular-nums text-success">
                      {formatINR(payment.amount)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-body-sm text-on-surface-muted">
            <span>{payments.length} payment{payments.length === 1 ? "" : "s"} shown</span>
            <span className="tabular-nums">Posted total: {formatINR(payments.reduce((total, payment) => total + payment.amount, 0))}</span>
          </div>
        </Card>

        <Card ref={panelRef} tabIndex={-1} className="scroll-mt-24 p-5 focus-visible:outline-none">
          <h2 className="border-b border-border pb-3 font-headline text-headline-sm text-on-surface">Payment Allocation</h2>
          <form className="mt-4 space-y-3" onSubmit={handleSubmit(submit)} noValidate>
            <FormField label="Open Invoice / Payer" htmlFor="pay-invoice" error={errors.invoiceId?.message} required>
              <Select id="pay-invoice" invalid={!!errors.invoiceId} {...register("invoiceId")}>
                <option value="">Select an open invoice</option>
                {pendingInvoices.map((invoice) => (
                  <option key={invoice.id} value={invoice.id}>
                    {invoice.number} — {invoice.billedParty} ({formatINR(invoiceOutstanding(invoice))})
                  </option>
                ))}
              </Select>
            </FormField>

            {selectedInvoice ? (
              <div className="space-y-1 rounded border border-border bg-surface-subtle p-3 text-body-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-on-surface-muted">Invoice amount</span>
                  <span className="tabular-nums">{formatINR(selectedInvoice.amount)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-on-surface-muted">Already paid</span>
                  <span className="tabular-nums text-success">{formatINR(selectedInvoice.paid)}</span>
                </div>
                <div className="flex justify-between gap-2 font-title text-title-sm">
                  <span>Outstanding</span>
                  <span className="tabular-nums text-danger">{formatINR(invoiceOutstanding(selectedInvoice))}</span>
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-3">
              <FormField label="Amount (₹)" htmlFor="pay-amount" error={errors.amount?.message} required>
                <Input id="pay-amount" type="number" min={1} step={500} invalid={!!errors.amount} {...register("amount")} />
              </FormField>
              <FormField label="Payment Date" htmlFor="pay-date" error={errors.date?.message} required>
                <Input id="pay-date" type="date" invalid={!!errors.date} {...register("date")} />
              </FormField>
              <FormField label="Method" htmlFor="pay-method" error={errors.method?.message} required>
                <Select id="pay-method" invalid={!!errors.method} {...register("method")}>
                  <option>Bank Transfer</option>
                  <option>UPI</option>
                  <option>Cash</option>
                  <option>Cheque</option>
                </Select>
              </FormField>
              <FormField label="Reference" htmlFor="pay-reference" error={errors.reference?.message} required>
                <Input id="pay-reference" placeholder="NEFT / UPI ref" invalid={!!errors.reference} {...register("reference")} />
              </FormField>
            </div>
            <FormField label="Note" htmlFor="pay-note" error={errors.note?.message} optional>
              <Textarea id="pay-note" rows={2} placeholder="Installment, advance or final settlement…" {...register("note")} />
            </FormField>

            <Button type="submit" className="w-full" disabled={pendingInvoices.length === 0}>
              Post & Allocate Payment
            </Button>
            {pendingInvoices.length === 0 ? (
              <p className="text-center text-body-sm text-on-surface-subtle">All invoices are fully settled.</p>
            ) : null}
          </form>
        </Card>
      </div>
    </>
  );
}
