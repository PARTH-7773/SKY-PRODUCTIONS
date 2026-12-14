"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import {
  AlertTriangle,
  CalendarClock,
  Download,
  MessageSquarePlus,
  ReceiptText,
  Search,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/providers/demo-store";
import { followUpSchema, formResolver } from "@/lib/validation";
import {
  invoiceIsOverdue,
  invoiceOutstanding,
  invoiceSettledStatus,
  invoiceTotals,
  openInvoices,
} from "@/lib/selectors";
import { formatINR } from "@/lib/currency";
import { daysOverdue, daysUntil, formatDate } from "@/lib/dates";
import { downloadCsv } from "@/lib/download";
import type { Invoice } from "@/types";
import { PageHeader } from "@/components/shared/page-header";
import { FilterDropdown } from "@/components/shared/filter-dropdown";
import { SearchInput } from "@/components/shared/search-input";
import { StatCard } from "@/components/shared/stat-card";
import { FormField } from "@/components/shared/form-field";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Modal } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { z } from "zod";

type FollowUpFormValues = z.infer<typeof followUpSchema>;

function dueLabel(invoice: Invoice) {
  if (invoiceIsOverdue(invoice)) {
    return { label: `${daysOverdue(invoice.dueDate)} Days Overdue`, status: "Overdue" };
  }
  return { label: `Due in ${Math.max(0, daysUntil(invoice.dueDate))} Days`, status: "Due soon" };
}

export function PendingPaymentsPage() {
  const { data, addFollowUp } = useDemoStore();
  const [search, setSearch] = useState("");
  const [partyType, setPartyType] = useState("all");
  const [tournamentId, setTournamentId] = useState("all");
  const [bracket, setBracket] = useState("all");
  const [noteInvoiceId, setNoteInvoiceId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FollowUpFormValues>({
    resolver: formResolver(followUpSchema),
    defaultValues: { note: "" },
  });

  const totals = invoiceTotals(data.invoices);
  const open = useMemo(() => openInvoices(data.invoices), [data.invoices]);
  const partiallyPaid = open.filter((invoice) => invoice.paid > 0).length;

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return open
      .filter((invoice) => {
        const matchesParty =
          partyType === "all" ||
          (partyType === "Organizer" && invoice.partyType === "Organizer") ||
          (partyType === "Sponsor" && invoice.partyType === "Sponsor");
        const matchesTournament = tournamentId === "all" || invoice.tournamentId === tournamentId;
        const matchesBracket =
          bracket === "all" ||
          (bracket === "overdue7" && daysOverdue(invoice.dueDate) > 7) ||
          (bracket === "overdue" && invoiceIsOverdue(invoice)) ||
          (bracket === "week" && !invoiceIsOverdue(invoice) && daysUntil(invoice.dueDate) >= 0 && daysUntil(invoice.dueDate) <= 7);
        const matchesSearch =
          !query ||
          `${invoice.number} ${invoice.billedParty} ${invoice.tournamentName} ${invoice.partyType}`
            .toLowerCase()
            .includes(query);
        return matchesParty && matchesTournament && matchesBracket && matchesSearch;
      })
      .sort((a, b) => daysOverdue(b.dueDate) - daysOverdue(a.dueDate));
  }, [bracket, open, partyType, search, tournamentId]);

  const noteInvoice = data.invoices.find((invoice) => invoice.id === noteInvoiceId) ?? null;

  const openNote = (invoice: Invoice) => {
    setNoteInvoiceId(invoice.id);
    reset({ note: "" });
  };

  const submitNote = (values: FollowUpFormValues) => {
    if (!noteInvoice) return;
    addFollowUp(noteInvoice.id, values.note);
    toast.success("Follow-up note logged", {
      description: `${noteInvoice.number} — ${noteInvoice.billedParty}`,
    });
    setNoteInvoiceId(null);
  };

  const exportRegister = () => {
    downloadCsv("sky-productions-pending-payments.csv", [
      [
        "Tournament",
        "Organizer / Sponsor",
        "Party Type",
        "Invoice #",
        "Invoice Date",
        "Due Date",
        "Invoice Amount",
        "Paid",
        "Pending",
        "Days Overdue",
        "Status",
      ],
      ...rows.map((invoice) => [
        invoice.tournamentName,
        invoice.billedParty,
        invoice.partyType,
        invoice.number,
        invoice.invoiceDate,
        invoice.dueDate,
        invoice.amount,
        invoice.paid,
        invoiceOutstanding(invoice),
        daysOverdue(invoice.dueDate),
        invoiceIsOverdue(invoice) ? "Overdue" : invoiceSettledStatus(invoice),
      ]),
    ]);
    toast.success("Pending payments exported", { description: `${rows.length} open invoices downloaded as CSV.` });
  };

  return (
    <>
      <PageHeader
        title="Pending Payments & Receivables"
        description="Follow up on outstanding organizer and sponsor balances, and prioritise the oldest overdue invoices."
        actions={
          <>
            <Button variant="secondary" onClick={exportRegister}>
              <Download className="h-4 w-4" aria-hidden="true" /> Export Register
            </Button>
            <Button asChild>
              <Link href="/payments?action=record">
                <Wallet className="h-4 w-4" aria-hidden="true" /> Record Payment
              </Link>
            </Button>
          </>
        }
      />

      <section aria-label="Accounts receivable summary" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Outstanding" value={formatINR(totals.outstanding)} icon={ReceiptText} />
        <StatCard
          label="Overdue Amount"
          value={formatINR(totals.overdue)}
          tone="danger"
          icon={AlertTriangle}
          emphasis={totals.overdue > 0}
          hint={`${open.filter(invoiceIsOverdue).length} overdue invoices`}
        />
        <StatCard
          label="Amount Due This Week"
          value={formatINR(totals.dueThisWeek)}
          tone="warning"
          icon={CalendarClock}
          hint="Next 7 days"
        />
        <StatCard
          label="Partially Paid Invoices"
          value={partiallyPaid}
          tone="accent"
          hint={`${open.length} open invoices total`}
        />
      </section>

      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <FilterDropdown
            ariaLabel="Filter by party type"
            value={partyType}
            onChange={setPartyType}
            options={[
              { label: "All Parties (Organizers & Sponsors)", value: "all" },
              { label: "Organizers Only", value: "Organizer" },
              { label: "Sponsors Only", value: "Sponsor" },
            ]}
          />
          <FilterDropdown
            ariaLabel="Filter by tournament"
            value={tournamentId}
            onChange={setTournamentId}
            options={[
              { label: "All Tournaments", value: "all" },
              ...data.tournaments.map((tournament) => ({ label: tournament.name, value: tournament.id })),
            ]}
          />
          <FilterDropdown
            ariaLabel="Filter by overdue bracket"
            value={bracket}
            onChange={setBracket}
            options={[
              { label: "All Overdue Brackets", value: "all" },
              { label: "Overdue > 7 Days", value: "overdue7" },
              { label: "All Overdue", value: "overdue" },
              { label: "Due This Week", value: "week" },
            ]}
          />
        </div>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search invoice, party or tournament..."
          className="w-full sm:w-72"
        />
      </Card>

      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>Payment Follow-Up Register</CardTitle>
            <p className="mt-0.5 text-body-sm text-on-surface-subtle">
              Rows are sorted by days overdue. Overdue balances are tinted for quick triage.
            </p>
          </div>
          <span className="font-label text-label-md tabular-nums text-on-surface-muted">
            {rows.length} open invoice{rows.length === 1 ? "" : "s"}
          </span>
        </CardHeader>

        {rows.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <Search className="mx-auto mb-2 h-5 w-5 text-on-surface-subtle" aria-hidden="true" />
            <p className="font-title text-title-sm text-on-surface">No pending payments match these filters</p>
            <p className="mt-1 text-body-sm text-on-surface-subtle">
              Try a different party type, tournament or overdue bracket.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Tournament</TableHead>
                <TableHead>Organizer / Sponsor</TableHead>
                <TableHead>Invoice #</TableHead>
                <TableHead className="text-right">Invoice Amt</TableHead>
                <TableHead className="text-right">Paid</TableHead>
                <TableHead className="text-right">Pending</TableHead>
                <TableHead>Days Overdue</TableHead>
                <TableHead>Follow-up Log</TableHead>
                <TableHead className="text-right">Follow-up Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((invoice) => {
                const due = dueLabel(invoice);
                const latest = invoice.followUps[invoice.followUps.length - 1];
                return (
                  <TableRow
                    key={invoice.id}
                    className={cn(
                      invoiceIsOverdue(invoice) && "bg-danger-surface/25 hover:bg-danger-surface/40",
                      !invoiceIsOverdue(invoice) &&
                        invoice.paid > 0 &&
                        "bg-warning-surface/25 hover:bg-warning-surface/40",
                    )}
                  >
                    <TableCell>
                      <p className="max-w-[210px] font-title text-title-sm text-on-surface">{invoice.tournamentName}</p>
                      <p className="font-mono text-mono-sm text-on-surface-subtle">{invoice.tournamentId}</p>
                    </TableCell>
                    <TableCell>
                      <p className="font-title text-title-sm text-on-surface">{invoice.billedParty}</p>
                      <StatusBadge status={invoice.partyType} shape="square" />
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-mono-sm text-on-surface-muted">
                      {invoice.number}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatINR(invoice.amount)}</TableCell>
                    <TableCell className="text-right tabular-nums text-success">{formatINR(invoice.paid)}</TableCell>
                    <TableCell className="text-right font-title text-title-sm tabular-nums text-danger">
                      {formatINR(invoiceOutstanding(invoice))}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={due.status} label={due.label} />
                      <p className="mt-1 whitespace-nowrap text-body-sm text-on-surface-subtle">
                        Due {formatDate(invoice.dueDate)}
                      </p>
                    </TableCell>
                    <TableCell>
                      {latest ? (
                        <div className="max-w-[220px]">
                          <p className="line-clamp-2 text-body-sm text-on-surface-muted">{latest.note}</p>
                          <p className="text-body-sm text-on-surface-subtle">
                            {formatDate(latest.date)} • {latest.by}
                          </p>
                        </div>
                      ) : (
                        <span className="text-body-sm text-on-surface-subtle">No follow-up yet</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="secondary" size="sm" onClick={() => openNote(invoice)}>
                          <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" /> Add Note
                        </Button>
                        <Button asChild variant="secondary" size="sm">
                          <Link href={`/payments?action=record&invoice=${invoice.id}`}>
                            <Wallet className="h-3.5 w-3.5" aria-hidden="true" /> Record
                          </Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-subtle px-4 py-3 text-body-sm text-on-surface-muted">
          <span>
            {rows.filter(invoiceIsOverdue).length} overdue • {rows.filter((invoice) => invoice.paid > 0).length} partially
            paid
          </span>
          <span className="font-title text-title-sm tabular-nums text-on-surface">
            Filtered pending: {formatINR(rows.reduce((total, invoice) => total + invoiceOutstanding(invoice), 0))}
          </span>
        </div>
      </Card>

      <Modal
        open={noteInvoice !== null}
        onOpenChange={(openState) => !openState && setNoteInvoiceId(null)}
        title="Add Follow-Up Note"
        description={
          noteInvoice
            ? `${noteInvoice.number} • ${noteInvoice.billedParty} • ${formatINR(invoiceOutstanding(noteInvoice))} pending`
            : undefined
        }
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setNoteInvoiceId(null)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit(submitNote)}>Save Note</Button>
          </>
        }
      >
        <form className="space-y-4" onSubmit={handleSubmit(submitNote)} noValidate>
          <FormField
            label="Follow-up Note"
            htmlFor="pending-note"
            error={errors.note?.message}
            hint="Record the call outcome, commitment date or next action."
            required
          >
            <Textarea
              id="pending-note"
              rows={4}
              placeholder="e.g. Called Vikram Patel. Cheque ready for collection on 18 Dec."
              invalid={!!errors.note}
              {...register("note")}
            />
          </FormField>
          {noteInvoice ? (
            <div className="rounded border border-border bg-surface-subtle p-3 text-body-sm">
              <p className="flex justify-between gap-3 text-on-surface-muted">
                <span>Due date</span>
                <span>{formatDate(noteInvoice.dueDate)}</span>
              </p>
              <p className="mt-1 flex justify-between gap-3 text-on-surface-muted">
                <span>Existing notes</span>
                <span className="tabular-nums text-on-surface">{noteInvoice.followUps.length}</span>
              </p>
            </div>
          ) : null}
        </form>
      </Modal>
    </>
  );
}
