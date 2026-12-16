"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ClipboardList,
  CreditCard,
  Download,
  FileText,
  MapPin,
  Package,
  Pencil,
  Plus,
  ReceiptText,
  Upload,
  Wallet,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/providers/demo-store";
import { formatINR, formatPercent, percentOf } from "@/lib/currency";
import { formatDate, formatDateRange } from "@/lib/dates";
import {
  budgetLineTotal,
  executionProgress,
  invoiceIsOverdue,
  invoiceOutstanding,
  requirementTotal,
  tournamentOutstanding,
} from "@/lib/selectors";
import { downloadFile } from "@/lib/download";
import { sum } from "@/lib/utils";
import type { Tournament, TournamentStatus } from "@/types";
import { ActivityTimeline } from "@/components/shared/activity-timeline";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Drawer } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { FormField } from "@/components/shared/form-field";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const statusOptions: TournamentStatus[] = [
  "Planning",
  "Quotation",
  "Confirmed",
  "In Progress",
  "Completed",
  "Postponed",
  "Cancelled",
];

const tabs = [
  "overview",
  "requirements",
  "equipment",
  "budget",
  "quotations",
  "execution",
  "invoices",
  "payments",
  "expenses",
  "documents",
] as const;

type TabValue = (typeof tabs)[number];

const categoryGroups = [
  { label: "Equipment", categories: ["Equipment", "Equipment Rental"] },
  { label: "Manpower", categories: ["Manpower"] },
  { label: "Transport", categories: ["Transportation"] },
  { label: "Food & Stay", categories: ["Accommodation", "Accommodation & Food", "Food"] },
  { label: "Technical", categories: ["Technical Setup"] },
  { label: "Other", categories: ["Other", "Contingency"] },
] as const;

export function TournamentDetailPage() {
  const params = useParams<{ id: string }>();
  const id = decodeURIComponent(params.id ?? "");
  const { data, updateTournament, toggleExecutionTask } = useDemoStore();
  const tournament = data.tournaments.find((item) => item.code === id || item.id === id);

  const [activeTab, setActiveTab] = useState<TabValue>("overview");
  const [editOpen, setEditOpen] = useState(false);
  const [draft, setDraft] = useState<Tournament | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const related = useMemo(() => {
    if (!tournament) {
      return {
        requirements: [],
        allocations: [],
        budgetLines: [],
        quotations: [],
        execution: [],
        invoices: [],
        payments: [],
        extras: [],
      };
    }
    const matchesTournament = (name: string) => name === tournament.name;
    return {
      requirements: data.requirements.filter((item) => item.tournamentId === tournament.id),
      allocations: data.equipment.flatMap((item) =>
        item.allocations
          .filter((allocation) => matchesTournament(allocation.tournament))
          .map((allocation) => ({ ...allocation, equipment: item })),
      ),
      budgetLines: data.budgets[tournament.id] ?? [],
      quotations: data.quotations.filter((item) => item.tournamentId === tournament.id),
      execution: data.executions.filter((item) => item.tournamentId === tournament.id),
      invoices: data.invoices.filter((item) => item.tournamentId === tournament.id),
      payments: data.payments.filter((item) => item.tournamentId === tournament.id),
      extras: data.extras.filter((item) => item.tournamentId === tournament.id),
    };
  }, [data, tournament]);

  if (!tournament) {
    return (
      <Card>
        <EmptyState
          title="Tournament not found"
          description={`No project matches “${id}”. It may have been removed or the link is incorrect.`}
          icon={FileText}
          action={
            <Button asChild size="sm">
              <Link href="/tournaments">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to tournaments
              </Link>
            </Button>
          }
        />
      </Card>
    );
  }

  const outstanding = tournamentOutstanding(tournament, data.invoices);
  const actualProfit = tournament.projectValue - tournament.actualExpenses;
  const progress = executionProgress(related.execution);
  const requirementsTotal = sum(related.requirements.map(requirementTotal));
  const expectedCost = sum(related.budgetLines.map(budgetLineTotal));
  const categoryAllocation = categoryGroups.map((group) => {
    const categories = group.categories as readonly string[];
    const budgetTotal = sum(
      related.budgetLines
        .filter((line) => categories.includes(line.category))
        .map(budgetLineTotal),
    );
    return {
      label: group.label,
      budget: budgetTotal,
      actual: expectedCost > 0 ? Math.round((budgetTotal / expectedCost) * tournament.actualExpenses) : 0,
    };
  });

  const openEdit = () => {
    setDraft({ ...tournament });
    setEditOpen(true);
  };

  const saveEdit = () => {
    if (!draft) return;
    updateTournament(tournament.id, {
      status: draft.status,
      projectValue: Number(draft.projectValue) || 0,
      estimatedCost: Number(draft.estimatedCost) || 0,
      venue: draft.venue,
      city: draft.city,
      paymentTerms: draft.paymentTerms,
      specialInstructions: draft.specialInstructions,
    });
    toast.success("Tournament updated", { description: `${tournament.code} saved.` });
    setEditOpen(false);
  };

  const changeStatus = (status: TournamentStatus) => {
    updateTournament(tournament.id, { status });
    toast.success("Project status updated", { description: `${tournament.code} → ${status}` });
  };

  const onUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    updateTournament(tournament.id, {
      documents: [
        {
          id: `DOC-${Date.now()}`,
          name: file.name,
          date: new Date().toISOString().slice(0, 10),
          size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        },
        ...tournament.documents,
      ],
    });
    toast.success("Document attached", { description: file.name });
  };

  const downloadDoc = (name: string) => {
    downloadFile(
      name.replace(/\.pdf$/i, ".txt"),
      `SKY PRODUCTIONs — ${tournament.name}\n${tournament.code}\n\nDocument: ${name}\nProject: ${tournament.organizer}\nVenue: ${tournament.venue}, ${tournament.city}\nDates: ${formatDateRange(tournament.startDate, tournament.endDate)}\n\nThis demo document is generated locally for preview. In production the signed file would be served by the backend.`,
    );
    toast.success("Demo document downloaded", { description: name });
  };

  const completedMilestones = related.execution.filter((task) => task.completed).length;

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href="/tournaments" className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface-muted hover:text-accent">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> All tournaments
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <span className="rounded bg-surface-muted px-2 py-0.5 font-mono text-mono-sm text-on-surface-muted">{tournament.code}</span>
            <StatusBadge status={tournament.status} />
            <StatusBadge status={tournament.paymentStatus} />
            <span className="text-body-sm text-on-surface-muted">
              {tournament.sport} • {tournament.matches} Matches • {tournament.grounds} {tournament.grounds === 1 ? "Ground" : "Grounds"}
            </span>
          </div>
          <p className="mt-1 text-body-md text-on-surface-muted">
            Organizer: <strong className="font-medium text-on-surface">{tournament.organizer}</strong> •{" "}
            {formatDateRange(tournament.startDate, tournament.endDate)} • {tournament.venue}, {tournament.city}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={openEdit}>
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
          </Button>
          <Button asChild variant="secondary" size="sm">
            <Link href={`/requirements?tournament=${tournament.id}`}>
              Tech Planner
            </Link>
          </Button>
          <Button asChild variant="secondary" size="sm">
            <Link href={`/budgets?tournament=${tournament.id}`}>
              Budget Sheet
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href={`/invoices?action=create&tournament=${tournament.id}`}>
              <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" /> Generate Invoice
            </Link>
          </Button>
        </div>
      </div>

      <section aria-label="Financial summary" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Project Value" value={formatINR(tournament.projectValue)} />
        <StatCard label="Estimated Cost" value={formatINR(tournament.estimatedCost)} />
        <StatCard label="Actual Expenses" value={formatINR(tournament.actualExpenses)} tone="warning" />
        <StatCard label="Amount Received" value={formatINR(tournament.received)} tone="success" />
        <StatCard label="Outstanding" value={formatINR(outstanding)} tone="danger" emphasis={outstanding > 0} />
        <StatCard
          label="Actual Profit"
          value={formatINR(actualProfit)}
          hint={`${formatPercent(percentOf(actualProfit, tournament.projectValue || 1))} margin`}
          tone={actualProfit >= 0 ? "success" : "danger"}
        />
      </section>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as TabValue)}>
        <TabsList aria-label="Tournament workspace tabs">
          {tabs.map((tab) => (
            <TabsTrigger key={tab} value={tab} className="capitalize">
              {tab}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
            <Card className="p-5 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-headline text-headline-sm text-on-surface">Project Progress Timeline</h2>
                <span className="font-label text-label-md tabular-nums text-on-surface-muted">{tournament.progress}% complete</span>
              </div>
              <div className="mb-5 mt-2 h-2 overflow-hidden rounded-full bg-surface-muted">
                <div className="h-full rounded-full bg-accent" style={{ width: `${tournament.progress}%` }} />
              </div>
              <ActivityTimeline events={tournament.timeline} />
              {tournament.timeline.length === 0 ? (
                <p className="rounded border border-border bg-surface-subtle p-3 text-body-sm text-on-surface-subtle">
                  Timeline events will appear as the project moves from planning to delivery.
                </p>
              ) : null}
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 text-body-sm sm:grid-cols-4">
                <div>
                  <p className="text-on-surface-subtle">Schedule</p>
                  <p className="mt-0.5 font-medium text-on-surface">{tournament.schedule}</p>
                </div>
                <div>
                  <p className="text-on-surface-subtle">Format</p>
                  <p className="mt-0.5 font-medium text-on-surface">{tournament.format}</p>
                </div>
                <div>
                  <p className="text-on-surface-subtle">Audience</p>
                  <p className="mt-0.5 font-medium tabular-nums text-on-surface">{tournament.expectedAudience.toLocaleString("en-IN")}</p>
                </div>
                <div>
                  <p className="text-on-surface-subtle">Payment Terms</p>
                  <p className="mt-0.5 font-medium text-on-surface">{tournament.paymentTerms}</p>
                </div>
              </div>
            </Card>

            <div className="space-y-6">
              <Card className="p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="font-headline text-headline-sm text-on-surface">Upcoming Tasks</h2>
                  <Link href="/execution" className="font-label text-label-md text-accent hover:underline">
                    Checklist →
                  </Link>
                </div>
                {tournament.tasks.length > 0 ? (
                  <ul className="space-y-2.5">
                    {tournament.tasks.map((task) => (
                      <li key={task.id} className="flex items-start gap-2.5 rounded border border-border bg-surface-subtle p-3">
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                            task.tone === "danger"
                              ? "bg-danger-surface text-danger"
                              : task.tone === "warning"
                                ? "bg-warning-surface text-warning"
                                : "bg-accent-surface text-accent"
                          }`}
                        >
                          <Wrench className="h-3 w-3" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-title text-title-sm text-on-surface">{task.title}</p>
                          <p className="text-body-sm text-on-surface-subtle">{task.description}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-body-sm text-on-surface-subtle">No open tasks for this project.</p>
                )}
              </Card>

              <Card className="p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="font-headline text-headline-sm text-on-surface">Additional Services</h2>
                  <Link href={`/execution?tournament=${tournament.id}`} className="font-label text-label-md text-accent hover:underline">
                    Manage →
                  </Link>
                </div>
                {related.extras.length > 0 ? (
                  <ul className="space-y-2">
                    {related.extras.map((extra) => (
                      <li key={extra.id} className="flex items-start justify-between gap-3 rounded border border-border bg-surface-subtle p-3">
                        <div className="min-w-0">
                          <p className="font-title text-title-sm text-on-surface">{extra.description}</p>
                          <p className="text-body-sm text-on-surface-subtle">{extra.requestedBy}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-title text-title-sm tabular-nums text-on-surface">{formatINR(extra.amount)}</p>
                          <StatusBadge status={extra.status} />
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-body-sm text-on-surface-subtle">No add-on services requested.</p>
                )}
              </Card>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Card padded className="flex items-start gap-3">
              <ClipboardList className="h-5 w-5 text-accent" aria-hidden="true" />
              <div>
                <p className="font-title text-title-sm text-on-surface">{related.requirements.length} requirements</p>
                <p className="text-body-sm text-on-surface-subtle">{formatINR(requirementsTotal)} estimated</p>
              </div>
            </Card>
            <Card padded className="flex items-start gap-3">
              <Package className="h-5 w-5 text-warning" aria-hidden="true" />
              <div>
                <p className="font-title text-title-sm text-on-surface">{related.allocations.length} equipment allocations</p>
                <p className="text-body-sm text-on-surface-subtle">Across {new Set(related.allocations.map((item) => item.equipment.id)).size} inventory lines</p>
              </div>
            </Card>
            <Card padded className="flex items-start gap-3">
              <Check className="h-5 w-5 text-success" aria-hidden="true" />
              <div>
                <p className="font-title text-title-sm text-on-surface">
                  {completedMilestones}/{progress.total} milestones complete
                </p>
                <p className="text-body-sm text-on-surface-subtle">{progress.percent}% execution progress</p>
              </div>
            </Card>
            <Card padded className="flex items-start gap-3">
              <Wallet className="h-5 w-5 text-success" aria-hidden="true" />
              <div>
                <p className="font-title text-title-sm text-on-surface">{related.payments.length} payments received</p>
                <p className="text-body-sm text-on-surface-subtle">{formatINR(tournament.received)} collected</p>
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="requirements" className="mt-6">
          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <CardTitle>Technical Requirements</CardTitle>
                <p className="mt-0.5 text-body-sm text-on-surface-subtle">
                  {related.requirements.length} lines • {formatINR(requirementsTotal)} estimated cost
                </p>
              </div>
              <Button asChild variant="secondary" size="sm">
                <Link href={`/requirements?tournament=${tournament.id}`}>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Open Planner
                </Link>
              </Button>
            </CardHeader>
            {related.requirements.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Item</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead className="text-right">Est. Cost</TableHead>
                    <TableHead>Approval</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {related.requirements.map((requirement) => (
                    <TableRow key={requirement.id}>
                      <TableCell>
                        <p className="font-title text-title-sm text-on-surface">{requirement.item}</p>
                        <p className="max-w-md text-body-sm text-on-surface-subtle">{requirement.specifications}</p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-body-sm text-on-surface-muted">{requirement.category}</TableCell>
                      <TableCell className="text-right text-body-sm tabular-nums">
                        {requirement.qty} {requirement.unit}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={requirement.source} shape="square" />
                      </TableCell>
                      <TableCell className="text-right font-title text-title-sm tabular-nums">{formatINR(requirementTotal(requirement))}</TableCell>
                      <TableCell>
                        <StatusBadge status={requirement.approval} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState
                title="No requirements captured"
                description="Build the equipment, crew and logistics plan for this tournament."
                icon={ClipboardList}
                action={
                  <Button asChild size="sm">
                    <Link href={`/requirements?tournament=${tournament.id}`}>Open requirements planner</Link>
                  </Button>
                }
              />
            )}
          </Card>
        </TabsContent>

        <TabsContent value="equipment" className="mt-6">
          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <CardTitle>Equipment Allocations</CardTitle>
                <p className="mt-0.5 text-body-sm text-on-surface-subtle">Units reserved for {formatDateRange(tournament.startDate, tournament.endDate)}</p>
              </div>
              <Button asChild variant="secondary" size="sm">
                <Link href="/equipment">Manage inventory</Link>
              </Button>
            </CardHeader>
            {related.allocations.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Equipment</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead>Allocation Dates</TableHead>
                    <TableHead>Condition</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {related.allocations.map((allocation) => (
                    <TableRow key={allocation.id}>
                      <TableCell className="font-title text-title-sm text-on-surface">{allocation.equipment.name}</TableCell>
                      <TableCell className="text-body-sm text-on-surface-muted">{allocation.equipment.category}</TableCell>
                      <TableCell className="text-right tabular-nums">{allocation.qty}</TableCell>
                      <TableCell className="whitespace-nowrap text-body-sm text-on-surface-muted">
                        {formatDateRange(allocation.from, allocation.to)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={allocation.equipment.condition} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState
                title="No equipment allocated"
                description="Reserve cameras, LED screens, audio and streaming gear for this tournament."
                icon={Package}
                action={
                  <Button asChild size="sm">
                    <Link href="/equipment">Open equipment inventory</Link>
                  </Button>
                }
              />
            )}
          </Card>
        </TabsContent>

        <TabsContent value="budget" className="mt-6">
          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
            <Card className="overflow-hidden xl:col-span-2">
              <CardHeader>
                <CardTitle>Estimated Cost Breakdown</CardTitle>
                <span className="text-body-sm text-on-surface-subtle">{related.budgetLines.length} cost lines</span>
              </CardHeader>
              {related.budgetLines.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Description</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {related.budgetLines.map((line) => (
                      <TableRow key={line.id}>
                        <TableCell>
                          <p className="font-title text-title-sm text-on-surface">{line.description}</p>
                          <p className="text-body-sm text-on-surface-subtle">{line.vendor}</p>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-body-sm text-on-surface-muted">{line.category}</TableCell>
                        <TableCell className="text-right tabular-nums">{line.qty}</TableCell>
                        <TableCell className="text-right font-title text-title-sm tabular-nums">{formatINR(budgetLineTotal(line))}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState
                  title="Budget not prepared"
                  description="Build a cost baseline before sending the quotation."
                  icon={FileText}
                  action={
                    <Button asChild size="sm">
                      <Link href={`/budgets?tournament=${tournament.id}`}>Open budget sheet</Link>
                    </Button>
                  }
                />
              )}
            </Card>
            <Card className="p-5">
              <h2 className="border-b border-border pb-3 font-headline text-headline-sm text-on-surface">Commercial Summary</h2>
              <dl className="mt-4 space-y-2.5 text-body-md">
                <div className="flex justify-between gap-3">
                  <dt className="text-on-surface-muted">Estimated cost</dt>
                  <dd className="font-medium tabular-nums">{formatINR(expectedCost)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-on-surface-muted">Negotiated price</dt>
                  <dd className="font-medium tabular-nums">{formatINR(tournament.projectValue)}</dd>
                </div>
                <div className="flex justify-between gap-3 border-t border-border pt-2.5">
                  <dt className="font-title text-title-md">Expected profit</dt>
                  <dd className="font-title text-title-md tabular-nums text-success">{formatINR(tournament.projectValue - expectedCost)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-on-surface-muted">Expected margin</dt>
                  <dd className="font-title text-title-sm tabular-nums text-success">
                    {formatPercent(percentOf(tournament.projectValue - expectedCost, tournament.projectValue || 1))}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-on-surface-muted">Actual expenses</dt>
                  <dd className="font-medium tabular-nums text-warning">{formatINR(tournament.actualExpenses)}</dd>
                </div>
              </dl>
              <Button asChild variant="secondary" size="sm" className="mt-4 w-full">
                <Link href={`/budgets?tournament=${tournament.id}`}>Edit budget</Link>
              </Button>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="quotations" className="mt-6">
          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <CardTitle>Quotations</CardTitle>
                <p className="mt-0.5 text-body-sm text-on-surface-subtle">Commercial proposals and accepted revisions</p>
              </div>
              <Button asChild variant="secondary" size="sm">
                <Link href={`/quotations?action=create&tournament=${tournament.id}`}>Create quotation</Link>
              </Button>
            </CardHeader>
            {related.quotations.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Quotation #</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Valid Until</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {related.quotations.map((quotation) => (
                    <TableRow key={quotation.id}>
                      <TableCell className="font-mono text-mono-sm">
                        {quotation.number} <span className="text-on-surface-subtle">(v{quotation.version})</span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-body-sm text-on-surface-muted">{formatDate(quotation.date)}</TableCell>
                      <TableCell className="whitespace-nowrap text-body-sm text-on-surface-muted">{formatDate(quotation.validUntil)}</TableCell>
                      <TableCell className="text-right font-title text-title-sm tabular-nums">{formatINR(quotation.lineItems.reduce((total, line) => total + line.qty * line.rate, 0) - quotation.discount)}</TableCell>
                      <TableCell>
                        <StatusBadge status={quotation.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild variant="link" size="sm" className="h-auto px-0">
                          <Link href={`/quotations?quote=${quotation.id}`}>View</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState
                title="No quotation created"
                description="Prepare the commercial quote once requirements and costing are approved."
                icon={FileText}
                action={
                  <Button asChild size="sm">
                    <Link href={`/quotations?action=create&tournament=${tournament.id}`}>Create quotation</Link>
                  </Button>
                }
              />
            )}
          </Card>
        </TabsContent>

        <TabsContent value="execution" className="mt-6">
          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
            <Card className="p-5 xl:col-span-2">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="font-headline text-headline-sm text-on-surface">Execution Checklist</h2>
                <span className="font-label text-label-md tabular-nums text-accent">
                  {progress.done} / {progress.total} milestones complete ({progress.percent}%)
                </span>
              </div>
              <div className="mb-4 h-2 overflow-hidden rounded-full bg-surface-muted">
                <div className="h-full rounded-full bg-accent" style={{ width: `${progress.percent}%` }} />
              </div>
              {related.execution.length > 0 ? (
                <ul className="divide-y divide-border">
                  {related.execution.map((task) => (
                    <li key={task.id}>
                      <label className="flex cursor-pointer items-center justify-between gap-3 py-3">
                        <span className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={task.completed}
                            onChange={() => {
                              toggleExecutionTask(task.id);
                              toast.success(task.completed ? "Milestone reopened" : "Milestone completed", { description: task.label });
                            }}
                            className="mt-0.5 h-4 w-4 accent-accent"
                          />
                          <span>
                            <span className={`block text-body-md ${task.completed ? "text-on-surface-muted line-through" : "text-on-surface"}`}>
                              {task.label}
                            </span>
                            <span className="text-body-sm text-on-surface-subtle">{task.phase}</span>
                          </span>
                        </span>
                        <StatusBadge status={task.completed ? "Completed" : "Pending"} />
                      </label>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  title="No execution checklist"
                  description="Create the production checklist for this tournament."
                  icon={Wrench}
                  action={
                    <Button asChild size="sm">
                      <Link href={`/execution?tournament=${tournament.id}`}>Open execution board</Link>
                    </Button>
                  }
                />
              )}
            </Card>
            <Card padded className="space-y-3">
              <h2 className="font-headline text-headline-sm text-on-surface">On-Site Notes</h2>
              <p className="rounded border border-border bg-surface-subtle p-3 text-body-sm text-on-surface-muted">
                {tournament.specialInstructions || "No special instructions recorded."}
              </p>
              <Button asChild variant="secondary" size="sm" className="w-full">
                <Link href={`/execution?tournament=${tournament.id}`}>Open execution board</Link>
              </Button>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="invoices" className="mt-6">
          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <CardTitle>Invoices</CardTitle>
                <p className="mt-0.5 text-body-sm text-on-surface-subtle">Organizer and sponsor invoices linked to this tournament</p>
              </div>
              <Button asChild size="sm">
                <Link href={`/invoices?action=create&tournament=${tournament.id}`}>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Create invoice
                </Link>
              </Button>
            </CardHeader>
            {related.invoices.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Invoice #</TableHead>
                    <TableHead>Billed to</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Outstanding</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {related.invoices.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell className="font-mono text-mono-sm">{invoice.number}</TableCell>
                      <TableCell>
                        <p className="font-title text-title-sm text-on-surface">{invoice.billedParty}</p>
                        <p className="text-body-sm text-on-surface-subtle">{invoice.partyType}</p>
                      </TableCell>
                      <TableCell className={`whitespace-nowrap text-body-sm ${invoiceIsOverdue(invoice) ? "font-medium text-danger" : "text-on-surface-muted"}`}>
                        {formatDate(invoice.dueDate)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{formatINR(invoice.amount)}</TableCell>
                      <TableCell className={`text-right font-title text-title-sm tabular-nums ${invoiceOutstanding(invoice) > 0 ? "text-warning" : "text-success"}`}>
                        {formatINR(invoiceOutstanding(invoice))}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={invoiceIsOverdue(invoice) ? "Overdue" : invoice.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState
                title="No invoices raised"
                description="Generate the organizer or sponsor invoice from the accepted quotation."
                icon={ReceiptText}
                action={
                  <Button asChild size="sm">
                    <Link href={`/invoices?action=create&tournament=${tournament.id}`}>Generate invoice</Link>
                  </Button>
                }
              />
            )}
          </Card>
        </TabsContent>

        <TabsContent value="payments" className="mt-6">
          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <CardTitle>Payment Receipts</CardTitle>
                <p className="mt-0.5 text-body-sm text-on-surface-subtle">{formatINR(tournament.received)} received against {formatINR(tournament.projectValue)}</p>
              </div>
              <Button asChild variant="secondary" size="sm">
                <Link href="/payments">Open payments ledger</Link>
              </Button>
            </CardHeader>
            {related.payments.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Payment ID</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Invoice</TableHead>
                    <TableHead>Method / Ref</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {related.payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell className="font-mono text-mono-sm text-on-surface-muted">{payment.code}</TableCell>
                      <TableCell className="whitespace-nowrap text-body-sm text-on-surface-muted">{formatDate(payment.date)}</TableCell>
                      <TableCell className="font-mono text-mono-sm">{payment.invoiceNumber}</TableCell>
                      <TableCell className="text-body-sm text-on-surface">
                        {payment.method} • {payment.reference}
                      </TableCell>
                      <TableCell className="text-right font-title text-title-sm tabular-nums text-success">+{formatINR(payment.amount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState
                title="No payments received"
                description="Record an organizer or sponsor payment against an issued invoice."
                icon={CreditCard}
                action={
                  <Button asChild size="sm">
                    <Link href="/payments?action=record">Record payment</Link>
                  </Button>
                }
              />
            )}
          </Card>
        </TabsContent>

        <TabsContent value="expenses" className="mt-6">
          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <CardTitle>Actual Project Expenses ({formatINR(tournament.actualExpenses)})</CardTitle>
                <p className="mt-0.5 text-body-sm text-on-surface-subtle">Indicative allocation from the approved budget baseline</p>
              </div>
              <span className={`font-label text-label-md tabular-nums ${tournament.actualExpenses > tournament.estimatedCost ? "text-warning" : "text-success"}`}>
                {tournament.actualExpenses > tournament.estimatedCost ? "+" : "−"}
                {formatINR(Math.abs(tournament.actualExpenses - tournament.estimatedCost))} vs {formatINR(tournament.estimatedCost)} budget
              </span>
            </CardHeader>
            <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
              {categoryAllocation.map((group) => (
                <div key={group.label} className="rounded border border-border bg-surface-subtle p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-label text-label-md text-on-surface-muted">{group.label}</p>
                    <p className="font-title text-title-sm tabular-nums text-on-surface">{formatINR(group.actual)}</p>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-muted">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${percentOf(group.budget, expectedCost || 1)}%` }} />
                  </div>
                  <p className="mt-1 text-body-sm text-on-surface-subtle tabular-nums">Budget baseline {formatINR(group.budget)}</p>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="documents" className="mt-6">
          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <CardTitle>Tournament Documents</CardTitle>
                <p className="mt-0.5 text-body-sm text-on-surface-subtle">Signed quotes, ground layouts and sponsor guidelines</p>
              </div>
              <input
                ref={fileRef}
                type="file"
                className="hidden"
                aria-label="Attach tournament document"
                onChange={(event) => {
                  onUpload(event.target.files);
                  event.target.value = "";
                }}
              />
              <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                <Upload className="h-3.5 w-3.5" aria-hidden="true" /> Attach document
              </Button>
            </CardHeader>
            {tournament.documents.length > 0 ? (
              <ul className="divide-y divide-border">
                {tournament.documents.map((document) => (
                  <li key={document.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-accent-surface text-accent">
                        <FileText className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-title text-title-sm text-on-surface">{document.name}</p>
                        <p className="text-body-sm text-on-surface-subtle">
                          {formatDate(document.date)} • {document.size}
                        </p>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => downloadDoc(document.name)}>
                      <Download className="h-3.5 w-3.5" aria-hidden="true" /> Download
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="No documents attached"
                description="Attach signed quotations, ground layouts or sponsor guidelines."
                icon={FileText}
                action={
                  <Button size="sm" onClick={() => fileRef.current?.click()}>
                    <Upload className="h-4 w-4" aria-hidden="true" /> Attach document
                  </Button>
                }
              />
            )}
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface px-4 py-3 text-body-sm text-on-surface-subtle shadow-sm">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-4 w-4" aria-hidden="true" /> {tournament.venue}, {tournament.city} •{" "}
          <CalendarDays className="h-4 w-4" aria-hidden="true" /> {formatDateRange(tournament.startDate, tournament.endDate)}
        </span>
        <Select
          aria-label="Update project status"
          value={tournament.status}
          onChange={(event) => changeStatus(event.target.value as TournamentStatus)}
          className="h-8 w-auto"
        >
          {statusOptions.map((status) => (
            <option key={status} value={status}>
              Mark as {status}
            </option>
          ))}
        </Select>
      </div>

      <Drawer
        open={editOpen}
        onOpenChange={setEditOpen}
        title="Edit Tournament"
        description={`${tournament.code} • ${tournament.name}`}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button onClick={saveEdit}>Save Changes</Button>
          </>
        }
      >
        {draft ? (
          <div className="space-y-4">
            <FormField label="Project status" htmlFor="edit-status">
              <Select
                id="edit-status"
                value={draft.status}
                onChange={(event) => setDraft({ ...draft, status: event.target.value as TournamentStatus })}
              >
                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </Select>
            </FormField>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Project value (₹)" htmlFor="edit-value">
                <Input
                  id="edit-value"
                  type="number"
                  value={draft.projectValue}
                  onChange={(event) => setDraft({ ...draft, projectValue: Number(event.target.value) })}
                />
              </FormField>
              <FormField label="Estimated cost (₹)" htmlFor="edit-cost">
                <Input
                  id="edit-cost"
                  type="number"
                  value={draft.estimatedCost}
                  onChange={(event) => setDraft({ ...draft, estimatedCost: Number(event.target.value) })}
                />
              </FormField>
            </div>
            <FormField label="Venue" htmlFor="edit-venue">
              <Input id="edit-venue" value={draft.venue} onChange={(event) => setDraft({ ...draft, venue: event.target.value })} />
            </FormField>
            <FormField label="City" htmlFor="edit-city">
              <Input id="edit-city" value={draft.city} onChange={(event) => setDraft({ ...draft, city: event.target.value })} />
            </FormField>
            <FormField label="Payment terms" htmlFor="edit-terms">
              <Input id="edit-terms" value={draft.paymentTerms} onChange={(event) => setDraft({ ...draft, paymentTerms: event.target.value })} />
            </FormField>
            <FormField label="Special instructions" htmlFor="edit-instructions">
              <Textarea
                id="edit-instructions"
                value={draft.specialInstructions}
                onChange={(event) => setDraft({ ...draft, specialInstructions: event.target.value })}
              />
            </FormField>
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
