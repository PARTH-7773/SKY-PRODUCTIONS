"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useFieldArray, useForm } from "react-hook-form";
import {
  Download,
  FileText,
  Plus,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/providers/demo-store";
import { formResolver, quotationSchema, type QuotationFormValues } from "@/lib/validation";
import { quotationSubtotal, quotationTotal } from "@/lib/selectors";
import { formatINR } from "@/lib/currency";
import { formatDate, todayInputValue } from "@/lib/dates";
import { downloadFile } from "@/lib/download";
import type { Quotation, QuotationStatus } from "@/types";
import { PageHeader } from "@/components/shared/page-header";
import { FormField } from "@/components/shared/form-field";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Drawer, Modal } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

const statuses: QuotationStatus[] = ["Draft", "Sent", "Negotiation", "Accepted", "Rejected", "Expired"];

const newLine = () => ({ id: `QL-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, description: "", qty: 1, rate: 0 });

const createDefaults = (tournamentId: string): QuotationFormValues => ({
  tournamentId,
  client: "",
  validUntil: todayInputValue(),
  lineItems: [newLine()],
  discount: 0,
  taxPercent: 0,
  terms: "50% advance on confirmation. Balance on event completion.",
  notes: "",
});

export function QuotationsPage() {
  const searchParams = useSearchParams();
  const { data, addQuotation, updateQuotation, reviseQuotation } = useDemoStore();
  const [selectedId, setSelectedId] = useState(searchParams.get("quote") ?? data.quotations[0]?.id ?? "");
  const [createOpen, setCreateOpen] = useState(searchParams.get("action") === "create");
  const [reviseOpen, setReviseOpen] = useState(false);
  const [revision, setRevision] = useState({ discount: 0, validUntil: todayInputValue(), summary: "" });

  const defaultTournament = data.tournaments[0];

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    formState: { errors },
  } = useForm<QuotationFormValues>({
    resolver: formResolver(quotationSchema),
    defaultValues: createDefaults(searchParams.get("tournament") ?? defaultTournament?.id ?? ""),
  });
  const { fields, append, remove } = useFieldArray({ control, name: "lineItems" });
  const watchedLines = watch("lineItems") ?? [];
  const watchedDiscount = watch("discount") ?? 0;
  const watchedTax = watch("taxPercent") ?? 0;
  const draftSubtotal = watchedLines.reduce((total, line) => total + (Number(line.qty) || 0) * (Number(line.rate) || 0), 0);
  const draftTotal = Math.max(0, draftSubtotal - (Number(watchedDiscount) || 0)) * (1 + (Number(watchedTax) || 0) / 100);

  const selected = data.quotations.find((quotation) => quotation.id === selectedId) ?? data.quotations[0] ?? null;

  useEffect(() => {
    const quote = searchParams.get("quote");
    if (quote) setSelectedId(quote);
    if (searchParams.get("action") === "create") {
      setCreateOpen(true);
      reset(createDefaults(searchParams.get("tournament") ?? data.tournaments[0]?.id ?? ""));
    }
    // Only react to the URL once per navigation; data changes should not reopen the drawer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const openCreate = () => {
    reset(createDefaults(defaultTournament?.id ?? ""));
    setCreateOpen(true);
  };

  const openRevision = (quotation: Quotation) => {
    setSelectedId(quotation.id);
    setRevision({
      discount: quotation.discount,
      validUntil: quotation.validUntil,
      summary: "",
    });
    setReviseOpen(true);
  };

  const submitCreate = (values: QuotationFormValues) => {
    const tournament = data.tournaments.find((item) => item.id === values.tournamentId);
    if (!tournament) {
      toast.error("Select a tournament for this quotation");
      return;
    }
    const created = addQuotation({
      tournamentId: tournament.id,
      tournamentName: tournament.name,
      client: values.client,
      date: todayInputValue(),
      validUntil: values.validUntil,
      status: "Draft",
      lineItems: values.lineItems,
      discount: values.discount,
      taxPercent: values.taxPercent,
      terms: values.terms,
      notes: values.notes ?? "",
    });
    setSelectedId(created.id);
    toast.success("Quotation created", { description: `${created.number} — ${tournament.name}` });
    setCreateOpen(false);
  };

  const submitRevision = () => {
    if (!selected) return;
    if (revision.discount > quotationSubtotal(selected)) {
      toast.error("Discount cannot exceed the quotation subtotal");
      return;
    }
    reviseQuotation(
      selected.id,
      { discount: revision.discount, validUntil: revision.validUntil, status: "Negotiation" },
      revision.summary.trim() || `Revised discount to ${formatINR(revision.discount)}.`,
    );
    toast.success("Quotation revised", { description: `${selected.number} updated to a new version.` });
    setReviseOpen(false);
  };

  const changeStatus = (status: QuotationStatus) => {
    if (!selected) return;
    updateQuotation(selected.id, { status });
    toast.success("Quotation status updated", { description: `${selected.number} → ${status}` });
  };

  const downloadQuotation = (quotation: Quotation) => {
    const lines = quotation.lineItems
      .map((line) => `${line.description}\t${line.qty}\t${formatINR(line.rate)}\t${formatINR(line.qty * line.rate)}`)
      .join("\n");
    downloadFile(
      `${quotation.number}-v${quotation.version}.txt`,
      [
        "SKY PRODUCTIONs — Official Broadcast Quotation",
        `${quotation.number} • Revision v${quotation.version}`,
        `Client: ${quotation.client}`,
        `Tournament: ${quotation.tournamentName}`,
        `Date: ${formatDate(quotation.date)} • Valid until: ${formatDate(quotation.validUntil)}`,
        "",
        "Line items",
        lines,
        "",
        `Subtotal: ${formatINR(quotationSubtotal(quotation))}`,
        `Discount: -${formatINR(quotation.discount)}`,
        `Tax (${quotation.taxPercent}%): ${formatINR(quotationTotal(quotation) - (quotationSubtotal(quotation) - quotation.discount))}`,
        `Total: ${formatINR(quotationTotal(quotation))}`,
        "",
        `Terms: ${quotation.terms}`,
        quotation.notes ? `Notes: ${quotation.notes}` : "",
      ].join("\n"),
    );
    toast.success("Quotation downloaded", { description: `${quotation.number}-v${quotation.version}.txt` });
  };

  const selectedSubtotal = selected ? quotationSubtotal(selected) : 0;
  const selectedTotal = selected ? quotationTotal(selected) : 0;

  return (
    <>
      <PageHeader
        title="Quotation Management"
        description="Prepare, revise and track commercial proposals from draft through acceptance."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => (selected ? downloadQuotation(selected) : toast.error("Select a quotation to download"))}
            >
              <Download className="h-4 w-4" aria-hidden="true" /> Download PDF
            </Button>
            <Button
              onClick={() => {
                if (!selected) {
                  toast.error("Select a quotation first");
                  return;
                }
                updateQuotation(selected.id, { status: "Sent" });
                toast.success("Quotation sent", { description: `${selected.number} emailed to ${selected.client}.` });
              }}
            >
              <Send className="h-4 w-4" aria-hidden="true" /> Send Quotation
            </Button>
          </>
        }
      />

      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>Quotations</CardTitle>
            <p className="mt-0.5 text-body-sm text-on-surface-subtle">{data.quotations.length} proposals across active tournaments</p>
          </div>
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Create Quotation
          </Button>
        </CardHeader>
        {data.quotations.length === 0 ? (
          <EmptyState
            title="No quotations yet"
            description="Create the first commercial proposal from an approved budget."
            icon={FileText}
            action={
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4" aria-hidden="true" /> Create quotation
              </Button>
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Quotation #</TableHead>
                <TableHead>Tournament & Organizer</TableHead>
                <TableHead>Date / Valid Until</TableHead>
                <TableHead className="text-right">Total Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.quotations.map((quotation) => (
                <TableRow
                  key={quotation.id}
                  className={cn(
                    "cursor-pointer",
                    quotation.id === selected?.id && "bg-accent-surface/40 hover:bg-accent-surface/60",
                  )}
                  onClick={() => setSelectedId(quotation.id)}
                >
                  <TableCell className="font-mono text-mono-sm text-on-surface">
                    {quotation.number} <span className="text-on-surface-subtle">(v{quotation.version})</span>
                  </TableCell>
                  <TableCell>
                    <p className="font-title text-title-sm text-on-surface">{quotation.tournamentName}</p>
                    <p className="text-body-sm text-on-surface-subtle">{quotation.client}</p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-body-sm text-on-surface-muted">
                    {formatDate(quotation.date)} → {formatDate(quotation.validUntil)}
                  </TableCell>
                  <TableCell className="text-right font-title text-title-sm tabular-nums">{formatINR(quotationTotal(quotation))}</TableCell>
                  <TableCell>
                    <StatusBadge status={quotation.status} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    <Button
                      variant="link"
                      size="sm"
                      className="h-auto px-1"
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedId(quotation.id);
                      }}
                    >
                      Preview
                    </Button>
                    <Button
                      variant="link"
                      size="sm"
                      className="h-auto px-1 text-on-surface-muted"
                      onClick={(event) => {
                        event.stopPropagation();
                        openRevision(quotation);
                      }}
                    >
                      Revise
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      {selected ? (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
          <Card className="space-y-5 p-6 xl:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <span className="font-mono text-mono-sm text-on-surface-subtle">
                  {selected.number} • Revision v{selected.version}
                </span>
                <h2 className="mt-1 font-headline text-headline-sm text-on-surface">SKY PRODUCTIONs — Official Broadcast Quotation</h2>
                <p className="text-body-sm text-on-surface-muted">
                  Client: {selected.client} • Tournament: {selected.tournamentName}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <StatusBadge status={selected.status} />
                <Select
                  aria-label="Update quotation status"
                  value={selected.status}
                  onChange={(event) => changeStatus(event.target.value as QuotationStatus)}
                  className="h-8 w-auto text-body-sm"
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      Mark as {status}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Service Line Item</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Unit Price</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {selected.lineItems.map((line) => (
                  <TableRow key={line.id}>
                    <TableCell className="text-body-sm text-on-surface">{line.description}</TableCell>
                    <TableCell className="text-right tabular-nums">{line.qty}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatINR(line.rate)}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{formatINR(line.qty * line.rate)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="flex flex-col items-end gap-1.5 border-t border-border pt-4 text-body-md">
              <div className="flex w-full max-w-xs justify-between gap-3">
                <span className="text-on-surface-muted">Subtotal</span>
                <span className="tabular-nums">{formatINR(selectedSubtotal)}</span>
              </div>
              <div className="flex w-full max-w-xs justify-between gap-3">
                <span className="text-on-surface-muted">Negotiated Discount</span>
                <span className="tabular-nums text-success">-{formatINR(selected.discount)}</span>
              </div>
              {selected.taxPercent > 0 ? (
                <div className="flex w-full max-w-xs justify-between gap-3">
                  <span className="text-on-surface-muted">Tax ({selected.taxPercent}%)</span>
                  <span className="tabular-nums">{formatINR(selectedTotal - (selectedSubtotal - selected.discount))}</span>
                </div>
              ) : null}
              <div className="flex w-full max-w-xs justify-between gap-3 border-t border-border pt-2 font-headline text-headline-sm text-on-surface">
                <span>Total</span>
                <span className="tabular-nums">{formatINR(selectedTotal)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-border pt-4 text-body-sm sm:grid-cols-2">
              <div>
                <p className="font-label text-label-md text-on-surface-muted">Terms</p>
                <p className="mt-1 text-on-surface-muted">{selected.terms}</p>
              </div>
              <div>
                <p className="font-label text-label-md text-on-surface-muted">Notes</p>
                <p className="mt-1 text-on-surface-muted">{selected.notes || "No additional notes."}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <Button variant="secondary" size="sm" onClick={() => downloadQuotation(selected)}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" /> Download
              </Button>
              <Button variant="secondary" size="sm" onClick={() => openRevision(selected)}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Create revision
              </Button>
              <Button size="sm" onClick={() => changeStatus("Accepted")}>
                Mark accepted
              </Button>
              <Button variant="danger-outline" size="sm" onClick={() => changeStatus("Rejected")}>
                Mark rejected
              </Button>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="border-b border-border pb-3 font-headline text-headline-sm text-on-surface">Revision History</h2>
            <ul className="mt-4 space-y-3 text-body-sm">
              {selected.revisions.map((entry, index) => (
                <li
                  key={`${entry.version}-${entry.date}`}
                  className={cn(
                    "rounded border p-3",
                    index === 0 ? "border-accent bg-accent-surface/30" : "border-border bg-surface-subtle",
                  )}
                >
                  <div className="flex items-center justify-between font-title text-title-sm text-on-surface">
                    <span>
                      v{entry.version}
                      {index === 0 ? " (Current)" : " (Archived)"}
                    </span>
                    <span className="tabular-nums">{formatINR(entry.total)}</span>
                  </div>
                  <p className="mt-1 text-on-surface-muted">
                    {formatDate(entry.date)} • {entry.summary}
                  </p>
                </li>
              ))}
            </ul>
            <dl className="mt-5 space-y-2 border-t border-border pt-4 text-body-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-muted">Valid until</dt>
                <dd>{formatDate(selected.validUntil)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-muted">Prepared on</dt>
                <dd>{formatDate(selected.date)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-muted">Tournament</dt>
                <dd className="text-right text-on-surface">{selected.tournamentName}</dd>
              </div>
            </dl>
          </Card>
        </div>
      ) : null}

      <Drawer
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create Quotation"
        description="Build the commercial proposal from costed service lines."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit(submitCreate)}>Save Quotation</Button>
          </>
        }
      >
        <form className="space-y-4" onSubmit={handleSubmit(submitCreate)} noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Tournament" htmlFor="quote-tournament" error={errors.tournamentId?.message} required>
              <Select id="quote-tournament" invalid={!!errors.tournamentId} {...register("tournamentId")}>
                {data.tournaments.map((tournament) => (
                  <option key={tournament.id} value={tournament.id}>
                    {tournament.name} ({tournament.code})
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Client" htmlFor="quote-client" error={errors.client?.message} required>
              <Input id="quote-client" placeholder="Organizer or sponsor name" invalid={!!errors.client} {...register("client")} />
            </FormField>
            <FormField label="Valid Until" htmlFor="quote-valid" error={errors.validUntil?.message} required>
              <Input id="quote-valid" type="date" invalid={!!errors.validUntil} {...register("validUntil")} />
            </FormField>
            <FormField label="Discount (₹)" htmlFor="quote-discount" error={errors.discount?.message}>
              <Input id="quote-discount" type="number" min={0} step={500} {...register("discount")} />
            </FormField>
          </div>

          <div className="space-y-3 rounded border border-border bg-surface-subtle p-3">
            <div className="flex items-center justify-between">
              <p className="font-label text-label-md text-on-surface">Service Line Items</p>
              <Button type="button" variant="secondary" size="sm" onClick={() => append(newLine())}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add line
              </Button>
            </div>
            {errors.lineItems?.message ? <p className="text-label-md text-danger">{errors.lineItems.message}</p> : null}
            {fields.map((field, index) => (
              <div key={field.id} className="grid grid-cols-1 gap-2 rounded border border-border bg-surface p-2 sm:grid-cols-12">
                <div className="sm:col-span-6">
                  <Input placeholder="Service description" aria-label={`Line ${index + 1} description`} {...register(`lineItems.${index}.description`)} />
                  {errors.lineItems?.[index]?.description?.message ? (
                    <p className="mt-1 text-label-md text-danger">{errors.lineItems[index]?.description?.message}</p>
                  ) : null}
                </div>
                <div className="sm:col-span-2">
                  <Input type="number" min={1} placeholder="Qty" aria-label={`Line ${index + 1} quantity`} {...register(`lineItems.${index}.qty`)} />
                </div>
                <div className="sm:col-span-3">
                  <Input type="number" min={0} placeholder="Rate" aria-label={`Line ${index + 1} rate`} {...register(`lineItems.${index}.rate`)} />
                </div>
                <div className="flex items-center justify-end sm:col-span-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="text-danger"
                    onClick={() => (fields.length > 1 ? remove(index) : toast.error("At least one line item is required"))}
                    aria-label={`Remove line ${index + 1}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Tax (%)" htmlFor="quote-tax" error={errors.taxPercent?.message}>
              <Input id="quote-tax" type="number" min={0} max={28} step={0.5} {...register("taxPercent")} />
            </FormField>
            <div className="rounded border border-border bg-surface-subtle p-3">
              <p className="font-label text-label-md text-on-surface-muted">Quotation Total</p>
              <p className="mt-0.5 font-headline text-headline-sm tabular-nums text-on-surface">{formatINR(Math.round(draftTotal))}</p>
            </div>
          </div>
          <FormField label="Terms & Conditions" htmlFor="quote-terms" error={errors.terms?.message} required>
            <Textarea id="quote-terms" invalid={!!errors.terms} {...register("terms")} />
          </FormField>
          <FormField label="Notes" htmlFor="quote-notes" error={errors.notes?.message} optional>
            <Textarea id="quote-notes" placeholder="Sponsor inclusions, assumptions or client requests…" {...register("notes")} />
          </FormField>
        </form>
      </Drawer>

      <Modal
        open={reviseOpen}
        onOpenChange={setReviseOpen}
        title={selected ? `Revise ${selected.number}` : "Revise Quotation"}
        description="Revision history is preserved. The new version becomes current immediately."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReviseOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submitRevision}>Save Revision</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Discount (₹)" htmlFor="revise-discount">
              <Input
                id="revise-discount"
                type="number"
                min={0}
                step={500}
                value={revision.discount}
                onChange={(event) => setRevision({ ...revision, discount: Number(event.target.value) })}
              />
            </FormField>
            <FormField label="Valid Until" htmlFor="revise-valid">
              <Input
                id="revise-valid"
                type="date"
                value={revision.validUntil}
                onChange={(event) => setRevision({ ...revision, validUntil: event.target.value })}
              />
            </FormField>
          </div>
          <FormField label="Revision Summary" htmlFor="revise-summary">
            <Textarea
              id="revise-summary"
              placeholder="e.g. Applied negotiated discount requested by the organizer."
              value={revision.summary}
              onChange={(event) => setRevision({ ...revision, summary: event.target.value })}
            />
          </FormField>
          {selected ? (
            <div className="rounded border border-border bg-surface-subtle p-3 text-body-sm">
              <div className="flex justify-between gap-3">
                <span className="text-on-surface-muted">Current total</span>
                <span className="tabular-nums">{formatINR(quotationTotal(selected))}</span>
              </div>
              <div className="mt-1 flex justify-between gap-3 font-title text-title-sm">
                <span>Revised total</span>
                <span className="tabular-nums">
                  {formatINR(
                    Math.round(
                      Math.max(0, selectedSubtotal - revision.discount) * (1 + selected.taxPercent / 100),
                    ),
                  )}
                </span>
              </div>
            </div>
          ) : null}
        </div>
      </Modal>
    </>
  );
}
