"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Download,
  FileText,
  Mail,
  Plus,
  ReceiptText,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/providers/demo-store";
import { formResolver, invoiceSchema, type InvoiceFormValues } from "@/lib/validation";
import {
  invoiceIsOverdue,
  invoiceOutstanding,
  invoiceSettledStatus,
  invoiceTotals,
  quotationTotal,
} from "@/lib/selectors";
import { formatINR } from "@/lib/currency";
import { formatDate, todayInputValue } from "@/lib/dates";
import { downloadCsv } from "@/lib/download";
import type { Invoice } from "@/types";
import { PageHeader } from "@/components/shared/page-header";
import { FilterDropdown } from "@/components/shared/filter-dropdown";
import { StatCard } from "@/components/shared/stat-card";
import { DataTable } from "@/components/shared/data-table";
import { FormField } from "@/components/shared/form-field";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Drawer } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const invoiceStatuses = ["Draft", "Issued", "Partially Paid", "Paid", "Overdue", "Cancelled"];

const createDefaults = (): InvoiceFormValues => ({
  tournamentId: "",
  billedParty: "",
  partyType: "Organizer",
  invoiceDate: todayInputValue(),
  dueDate: "2027-01-15",
  amount: 0,
  description: "Broadcast production services as per accepted scope of work.",
  notes: "",
});

export function InvoicesPage() {
  const searchParams = useSearchParams();
  const { data, addInvoice, addFollowUp } = useDemoStore();
  const [createOpen, setCreateOpen] = useState(searchParams.get("action") === "create");
  const [clientType, setClientType] = useState("all");
  const [status, setStatus] = useState("all");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [followUpNote, setFollowUpNote] = useState("");

  const defaultTournamentId = searchParams.get("tournament") ?? data.tournaments[0]?.id ?? "";

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InvoiceFormValues>({
    resolver: formResolver(invoiceSchema),
    defaultValues: { ...createDefaults(), tournamentId: defaultTournamentId },
  });

  useEffect(() => {
    if (searchParams.get("action") === "create") {
      setCreateOpen(true);
      reset({ ...createDefaults(), tournamentId: searchParams.get("tournament") ?? data.tournaments[0]?.id ?? "" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const filtered = useMemo(() => {
    return data.invoices.filter((invoice) => {
      const matchesClient =
        clientType === "all" || (clientType === "Organizer" && invoice.partyType === "Organizer") || (clientType === "Sponsor" && invoice.partyType === "Sponsor");
      const settled = invoiceIsOverdue(invoice) ? "Overdue" : invoiceSettledStatus(invoice);
      const matchesStatus = status === "all" || settled === status;
      return matchesClient && matchesStatus;
    });
  }, [clientType, data.invoices, status]);

  const totals = invoiceTotals(data.invoices);
  const detail = data.invoices.find((invoice) => invoice.id === detailId) ?? null;
  const partiallyPaid = data.invoices.filter((invoice) => invoice.paid > 0 && invoice.paid < invoice.amount).length;

  const openCreate = () => {
    reset({ ...createDefaults(), tournamentId: data.tournaments[0]?.id ?? "" });
    setCreateOpen(true);
  };

  const generateFromQuotation = () => {
    const quotation = data.quotations.find((item) => item.status === "Accepted");
    if (!quotation) {
      toast.error("No accepted quotation", { description: "Accept a quotation before generating an invoice." });
      return;
    }
    reset({
      tournamentId: quotation.tournamentId,
      billedParty: quotation.client,
      partyType: "Organizer",
      invoiceDate: todayInputValue(),
      dueDate: "2027-01-15",
      amount: quotationTotal(quotation),
      description: `${quotation.tournamentName} — accepted quotation ${quotation.number} (v${quotation.version}).`,
      notes: quotation.terms,
    });
    setCreateOpen(true);
    toast.success("Invoice prefilled from quotation", { description: `${quotation.number} • ${formatINR(quotationTotal(quotation))}` });
  };

  const submitInvoice = (values: InvoiceFormValues) => {
    const tournament = data.tournaments.find((item) => item.id === values.tournamentId);
    if (!tournament) {
      toast.error("Select a tournament");
      return;
    }
    const invoice = addInvoice({
      ...values,
      tournamentName: tournament.name,
    });
    toast.success("Invoice created", { description: `${invoice.number} — ${formatINR(invoice.amount)}` });
    setCreateOpen(false);
    setDetailId(invoice.id);
  };

  const submitFollowUp = () => {
    if (!detail) return;
    if (followUpNote.trim().length < 5) {
      toast.error("Follow-up note must be at least 5 characters");
      return;
    }
    addFollowUp(detail.id, followUpNote.trim());
    toast.success("Follow-up logged", { description: `${detail.number} — ${detail.billedParty}` });
    setFollowUpNote("");
  };

  const exportInvoices = () => {
    downloadCsv("sky-productions-invoices.csv", [
      ["Invoice #", "Tournament", "Billed Party", "Type", "Invoice Date", "Due Date", "Amount", "Paid", "Outstanding", "Status"],
      ...filtered.map((invoice) => [
        invoice.number,
        invoice.tournamentName,
        invoice.billedParty,
        invoice.partyType,
        invoice.invoiceDate,
        invoice.dueDate,
        invoice.amount,
        invoice.paid,
        invoiceOutstanding(invoice),
        invoiceIsOverdue(invoice) ? "Overdue" : invoiceSettledStatus(invoice),
      ]),
    ]);
    toast.success("Invoice register exported", { description: `${filtered.length} invoices downloaded as CSV.` });
  };

  const columns = useMemo<ColumnDef<Invoice, unknown>[]>(
    () => [
      {
        accessorKey: "number",
        header: "Invoice #",
        cell: ({ row }) => <span className="font-mono text-mono-sm text-on-surface">{row.original.number}</span>,
      },
      {
        accessorKey: "tournamentName",
        header: "Tournament",
        cell: ({ row }) => (
          <span className="block max-w-[220px] text-body-sm text-on-surface">{row.original.tournamentName}</span>
        ),
      },
      {
        accessorKey: "billedParty",
        header: "Billed To & Type",
        cell: ({ row }) => (
          <div>
            <p className="font-title text-title-sm text-on-surface">{row.original.billedParty}</p>
            <StatusBadge
              status={row.original.partyType === "Organizer" ? "Organizer" : "Sponsor"}
              shape="square"
              className={row.original.partyType === "Sponsor" ? "bg-info-surface text-on-info-surface" : undefined}
            />
          </div>
        ),
      },
      {
        accessorKey: "dueDate",
        header: "Due Date",
        cell: ({ row }) => (
          <span className={`whitespace-nowrap text-body-sm ${invoiceIsOverdue(row.original) ? "font-medium text-danger" : "text-on-surface-muted"}`}>
            {formatDate(row.original.dueDate)}
          </span>
        ),
      },
      {
        accessorKey: "amount",
        header: "Invoice Amt",
        cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.amount)}</span>,
        meta: { align: "right" },
      },
      {
        accessorKey: "paid",
        header: "Paid",
        cell: ({ row }) => <span className="tabular-nums text-success">{formatINR(row.original.paid)}</span>,
        meta: { align: "right" },
      },
      {
        id: "outstanding",
        header: "Outstanding",
        cell: ({ row }) => {
          const outstanding = invoiceOutstanding(row.original);
          return (
            <span className={`font-title text-title-sm tabular-nums ${outstanding > 0 ? "text-danger" : "text-success"}`}>
              {formatINR(outstanding)}
            </span>
          );
        },
        meta: { align: "right" },
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={invoiceIsOverdue(row.original) ? "Overdue" : invoiceSettledStatus(row.original)} />,
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <Button
            variant="link"
            size="sm"
            className="h-auto px-0"
            onClick={(event) => {
              event.stopPropagation();
              setDetailId(row.original.id);
            }}
          >
            View
          </Button>
        ),
        meta: { align: "right" },
      },
    ],
    [],
  );

  return (
    <>
      <PageHeader
        title="Invoice Management"
        description="Raise organizer and sponsor invoices per tournament and monitor collection against each bill."
        actions={
          <>
            <Button variant="secondary" onClick={generateFromQuotation}>
              <FileText className="h-4 w-4" aria-hidden="true" /> Generate from Quotation
            </Button>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Create Manual Invoice
            </Button>
          </>
        }
      />

      <section aria-label="Invoice summary" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Revenue Invoiced" value={formatINR(totals.invoiced)} icon={ReceiptText} />
        <StatCard label="Cash Collected" value={formatINR(totals.collected)} tone="success" icon={Wallet} />
        <StatCard label="Outstanding" value={formatINR(totals.outstanding)} tone="warning" />
        <StatCard label="Overdue Amount" value={formatINR(totals.overdue)} tone="danger" emphasis={totals.overdue > 0} />
      </section>

      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <FilterDropdown
            ariaLabel="Filter by client type"
            value={clientType}
            onChange={setClientType}
            options={[
              { label: "All Client Types", value: "all" },
              { label: "Tournament Organizer", value: "Organizer" },
              { label: "Sponsor", value: "Sponsor" },
            ]}
          />
          <FilterDropdown
            ariaLabel="Filter by invoice status"
            value={status}
            onChange={setStatus}
            options={[{ label: "All Statuses", value: "all" }, ...invoiceStatuses.map((item) => ({ label: item, value: item }))]}
          />
          <span className="text-body-sm text-on-surface-muted">
            {partiallyPaid} partially paid invoice{partiallyPaid === 1 ? "" : "s"} • {filtered.length} shown
          </span>
        </div>
        <Button variant="secondary" size="sm" onClick={exportInvoices}>
          <Download className="h-3.5 w-3.5" aria-hidden="true" /> Export CSV
        </Button>
      </Card>

      <DataTable
        columns={columns}
        data={filtered}
        initialPageSize={10}
        onRowClick={(invoice) => setDetailId(invoice.id)}
        emptyTitle="No invoices match these filters"
        emptyDescription="Try another client type, status or create a new invoice."
        emptyAction={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Create invoice
          </Button>
        }
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-body-sm text-on-surface-muted">
            <span>Organizer and Sponsor invoices are tracked separately per tournament.</span>
            <span className="font-title text-title-sm tabular-nums text-on-surface">
              Outstanding: {formatINR(totals.outstanding)}
            </span>
          </div>
        }
      />

      <Drawer
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create Manual Invoice"
        description="Raise a new bill against a tournament organizer or sponsor."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit(submitInvoice)}>Create Invoice</Button>
          </>
        }
      >
        <form className="space-y-4" onSubmit={handleSubmit(submitInvoice)} noValidate>
          <FormField label="Tournament" htmlFor="inv-tournament" error={errors.tournamentId?.message} required>
            <Select id="inv-tournament" invalid={!!errors.tournamentId} {...register("tournamentId")}>
              <option value="">Select tournament</option>
              {data.tournaments.map((tournament) => (
                <option key={tournament.id} value={tournament.id}>
                  {tournament.name} ({tournament.code})
                </option>
              ))}
            </Select>
          </FormField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Billed Party" htmlFor="inv-party" error={errors.billedParty?.message} required>
              <Input id="inv-party" placeholder="Organizer or sponsor" invalid={!!errors.billedParty} {...register("billedParty")} />
            </FormField>
            <FormField label="Client Type" htmlFor="inv-type" error={errors.partyType?.message} required>
              <Select id="inv-type" {...register("partyType")}>
                <option>Organizer</option>
                <option>Sponsor</option>
              </Select>
            </FormField>
            <FormField label="Invoice Date" htmlFor="inv-date" error={errors.invoiceDate?.message} required>
              <Input id="inv-date" type="date" invalid={!!errors.invoiceDate} {...register("invoiceDate")} />
            </FormField>
            <FormField label="Due Date" htmlFor="inv-due" error={errors.dueDate?.message} required>
              <Input id="inv-due" type="date" invalid={!!errors.dueDate} {...register("dueDate")} />
            </FormField>
          </div>
          <FormField label="Invoice Amount (₹)" htmlFor="inv-amount" error={errors.amount?.message} required>
            <Input id="inv-amount" type="number" min={1} step={1000} invalid={!!errors.amount} {...register("amount")} />
          </FormField>
          <FormField label="Line Description" htmlFor="inv-desc" error={errors.description?.message} required>
            <Textarea id="inv-desc" invalid={!!errors.description} {...register("description")} />
          </FormField>
          <FormField label="Notes" htmlFor="inv-notes" error={errors.notes?.message} optional>
            <Textarea id="inv-notes" placeholder="Payment terms, PO reference, billing instructions…" {...register("notes")} />
          </FormField>
        </form>
      </Drawer>

      <Drawer
        open={detail !== null}
        onOpenChange={(open) => !open && setDetailId(null)}
        title={detail ? detail.number : "Invoice"}
        description={detail ? `${detail.tournamentName} • ${detail.billedParty}` : undefined}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDetailId(null)}>
              Close
            </Button>
            {detail && invoiceOutstanding(detail) > 0 ? (
              <Button asChild>
                <Link href="/payments?action=record">Record Payment</Link>
              </Button>
            ) : null}
          </>
        }
      >
        {detail ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={invoiceIsOverdue(detail) ? "Overdue" : invoiceSettledStatus(detail)} />
                <StatusBadge status={detail.partyType} shape="square" />
              </div>
              <span className="text-body-sm text-on-surface-muted">Due {formatDate(detail.dueDate)}</span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded border border-border bg-surface-subtle p-3">
                <p className="font-label text-label-md text-on-surface-muted">Invoice</p>
                <p className="font-title text-title-sm tabular-nums text-on-surface">{formatINR(detail.amount)}</p>
              </div>
              <div className="rounded border border-border bg-surface-subtle p-3">
                <p className="font-label text-label-md text-on-surface-muted">Paid</p>
                <p className="font-title text-title-sm tabular-nums text-success">{formatINR(detail.paid)}</p>
              </div>
              <div className="rounded border border-border bg-surface-subtle p-3">
                <p className="font-label text-label-md text-on-surface-muted">Outstanding</p>
                <p className={`font-title text-title-sm tabular-nums ${invoiceOutstanding(detail) > 0 ? "text-danger" : "text-success"}`}>
                  {formatINR(invoiceOutstanding(detail))}
                </p>
              </div>
            </div>

            <section>
              <h3 className="mb-2 font-headline text-headline-sm text-on-surface">Invoice Lines</h3>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Rate</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detail.lineItems.map((line) => (
                    <TableRow key={line.id}>
                      <TableCell className="text-body-sm">{line.description}</TableCell>
                      <TableCell className="text-right tabular-nums">{line.qty}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatINR(line.rate)}</TableCell>
                      <TableCell className="text-right font-medium tabular-nums">{formatINR(line.qty * line.rate)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </section>

            {detail.notes ? (
              <p className="rounded border border-border bg-surface-subtle p-3 text-body-sm text-on-surface-muted">{detail.notes}</p>
            ) : null}

            <section>
              <h3 className="mb-2 flex items-center gap-1.5 font-headline text-headline-sm text-on-surface">
                <Mail className="h-4 w-4" aria-hidden="true" /> Follow-ups
              </h3>
              {detail.followUps.length === 0 ? (
                <p className="rounded border border-dashed border-border px-3 py-3 text-body-sm text-on-surface-subtle">
                  No follow-ups recorded yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {detail.followUps.map((entry) => (
                    <li key={entry.id} className="rounded border border-border bg-surface-subtle p-3 text-body-sm">
                      <p className="text-on-surface">{entry.note}</p>
                      <p className="mt-1 text-on-surface-subtle">
                        {formatDate(entry.date)} • {entry.by}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 space-y-2">
                <Textarea
                  aria-label="Follow-up note"
                  placeholder="Log a call, reminder or commitment from the client…"
                  value={followUpNote}
                  onChange={(event) => setFollowUpNote(event.target.value)}
                  rows={2}
                />
                <Button size="sm" onClick={submitFollowUp}>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add Follow-up Note
                </Button>
              </div>
            </section>
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
