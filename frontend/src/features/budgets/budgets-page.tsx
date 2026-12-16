"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import {
  Calculator,
  CheckCircle2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/providers/demo-store";
import { budgetLineSchema, formResolver, type BudgetLineFormValues } from "@/lib/validation";
import { budgetLineTotal, budgetTotals } from "@/lib/selectors";
import { formatINR, formatPercent, percentOf } from "@/lib/currency";
import type { BudgetCategory, BudgetLine } from "@/types";
import { PageHeader } from "@/components/shared/page-header";
import { FormField } from "@/components/shared/form-field";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog, Drawer } from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const budgetCategories: BudgetCategory[] = [
  "Equipment",
  "Equipment Rental",
  "Manpower",
  "Transportation",
  "Accommodation",
  "Accommodation & Food",
  "Food",
  "Technical Setup",
  "Other",
  "Contingency",
];

const categoryGroups = [
  { label: "Equipment Cost", categories: ["Equipment", "Equipment Rental"] as BudgetCategory[] },
  { label: "Manpower Cost", categories: ["Manpower"] as BudgetCategory[] },
  { label: "Transportation Cost", categories: ["Transportation"] as BudgetCategory[] },
  { label: "Other Costs (Food, Setup)", categories: ["Accommodation", "Accommodation & Food", "Food", "Technical Setup", "Other", "Contingency"] as BudgetCategory[] },
];

const defaults: BudgetLineFormValues = {
  category: "Equipment Rental",
  description: "",
  qty: 1,
  unitCost: 0,
  vendor: "",
};

export function BudgetsPage() {
  const searchParams = useSearchParams();
  const { data, addBudgetLine, updateBudgetLine, deleteBudgetLine, updateTournament } = useDemoStore();
  const [selectedId, setSelectedId] = useState(searchParams.get("tournament") ?? data.tournaments[0]?.id ?? "");
  const [addOpen, setAddOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<BudgetLine | null>(null);
  const [sellingPrice, setSellingPrice] = useState(0);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BudgetLineFormValues>({
    resolver: formResolver(budgetLineSchema),
    defaultValues: defaults,
  });

  useEffect(() => {
    const tournament = searchParams.get("tournament");
    if (tournament) setSelectedId(tournament);
  }, [searchParams]);

  const tournament = data.tournaments.find((item) => item.id === selectedId) ?? data.tournaments[0];
  const lines = useMemo(() => (tournament ? data.budgets[tournament.id] ?? [] : []), [data.budgets, tournament]);
  const totals = budgetTotals(lines, sellingPrice);
  const expectedProfit = sellingPrice - totals.total;

  useEffect(() => {
    if (tournament) setSellingPrice(tournament.projectValue);
  }, [tournament]);

  const groupTotals = categoryGroups.map((group) => ({
    ...group,
    total: lines
      .filter((line) => group.categories.includes(line.category))
      .reduce((total, line) => total + budgetLineTotal(line), 0),
  }));

  const saveBudget = () => {
    if (!tournament) return;
    updateTournament(tournament.id, { projectValue: sellingPrice, estimatedCost: totals.total });
    toast.success("Budget saved", {
      description: `${tournament.code} cost baseline updated to ${formatINR(totals.total)}.`,
    });
  };

  const approveBudget = () => {
    if (!tournament) return;
    updateTournament(tournament.id, {
      projectValue: sellingPrice,
      estimatedCost: totals.total,
      status: tournament.status === "Planning" ? "Quotation" : tournament.status,
    });
    toast.success("Budget approved", {
      description: `${tournament.code} baseline locked at ${formatINR(totals.total)}.`,
    });
  };

  const submitLine = (values: BudgetLineFormValues) => {
    if (!tournament) return;
    addBudgetLine(tournament.id, values);
    toast.success("Cost line added", { description: values.description });
    reset(defaults);
    setAddOpen(false);
  };

  if (!tournament) {
    return (
      <Card>
        <EmptyState
          title="No tournaments available"
          description="Create a tournament before preparing a cost estimate."
          icon={Calculator}
          action={
            <Button asChild size="sm">
              <Link href="/tournaments/new">Create tournament</Link>
            </Button>
          }
        />
      </Card>
    );
  }

  return (
    <>
      <PageHeader
        title="Project Costing & Budget Estimation"
        description="Edit the live cost sheet, set the negotiated selling price and monitor expected profitability."
        actions={
          <>
            <Button variant="secondary" onClick={saveBudget}>
              <Save className="h-4 w-4" aria-hidden="true" /> Save Budget
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                toast.success("Budget revision started", {
                  description: "Existing lines remain editable. Save to publish the revision.",
                })
              }
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Revise Budget
            </Button>
            <Button onClick={approveBudget}>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Approve Budget
            </Button>
          </>
        }
      />

      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-label text-label-md text-on-surface-muted">Tournament:</span>
          <Select
            aria-label="Select tournament"
            value={tournament.id}
            onChange={(event) => setSelectedId(event.target.value)}
            className="h-9 w-full max-w-md font-medium sm:w-auto"
          >
            {data.tournaments.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} ({item.code})
              </option>
            ))}
          </Select>
          <StatusBadge
            status={tournament.status === "Planning" || tournament.status === "Quotation" ? "Pending" : "Approved"}
            label={tournament.status === "Planning" || tournament.status === "Quotation" ? "Approval Pending" : "Approved Baseline"}
          />
        </div>
        <Button variant="subtle" size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Add Cost Line
        </Button>
      </Card>

      <section aria-label="Budget summary" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Estimated Cost" value={formatINR(totals.total)} />
        <StatCard label="Negotiated Price" value={formatINR(sellingPrice)} tone="accent" />
        <StatCard label="Expected Profit" value={formatINR(expectedProfit)} tone={expectedProfit >= 0 ? "success" : "danger"} />
        <StatCard label="Expected Margin" value={formatPercent(percentOf(expectedProfit, sellingPrice || 1))} tone={expectedProfit >= 0 ? "success" : "danger"} />
      </section>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <Card className="overflow-hidden xl:col-span-2">
          <CardHeader>
            <CardTitle>Estimated Cost Breakdown</CardTitle>
            <span className="text-body-sm text-on-surface-subtle">
              {new Set(lines.map((line) => line.category)).size} cost categories • INR (₹)
            </span>
          </CardHeader>
          {lines.length === 0 ? (
            <EmptyState
              title="No cost lines yet"
              description="Add the first line to start building this tournament's budget."
              icon={Calculator}
              action={
                <Button size="sm" onClick={() => setAddOpen(true)}>
                  <Plus className="h-4 w-4" aria-hidden="true" /> Add cost line
                </Button>
              }
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-[220px]">Description</TableHead>
                  <TableHead className="min-w-[150px]">Category</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Unit Cost</TableHead>
                  <TableHead className="text-right">Total Cost</TableHead>
                  <TableHead className="min-w-[150px]">Vendor / Staff</TableHead>
                  <TableHead className="text-right">Remove</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lines.map((line) => (
                  <TableRow key={line.id}>
                    <TableCell>
                      <Input
                        aria-label={`Description for ${line.description}`}
                        value={line.description}
                        onChange={(event) => updateBudgetLine(tournament.id, line.id, { description: event.target.value })}
                        className="h-8 min-w-[200px] border-transparent bg-transparent px-2 hover:border-border"
                      />
                    </TableCell>
                    <TableCell>
                      <Select
                        aria-label={`Category for ${line.description}`}
                        value={line.category}
                        onChange={(event) =>
                          updateBudgetLine(tournament.id, line.id, { category: event.target.value as BudgetCategory })
                        }
                        className="h-8 min-w-[140px] border-transparent bg-transparent px-2 hover:border-border"
                      >
                        {budgetCategories.map((category) => (
                          <option key={category}>{category}</option>
                        ))}
                      </Select>
                    </TableCell>
                    <TableCell className="text-right">
                      <Input
                        aria-label={`Quantity for ${line.description}`}
                        type="number"
                        min={0}
                        step={1}
                        value={line.qty}
                        onChange={(event) => updateBudgetLine(tournament.id, line.id, { qty: Number(event.target.value) })}
                        className="h-8 w-20 border-transparent bg-transparent px-2 text-right hover:border-border"
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Input
                        aria-label={`Unit cost for ${line.description}`}
                        type="number"
                        min={0}
                        step={100}
                        value={line.unitCost}
                        onChange={(event) => updateBudgetLine(tournament.id, line.id, { unitCost: Number(event.target.value) })}
                        className="h-8 w-24 border-transparent bg-transparent px-2 text-right hover:border-border"
                      />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-title text-title-sm tabular-nums text-on-surface">
                      {formatINR(budgetLineTotal(line))}
                    </TableCell>
                    <TableCell>
                      <Input
                        aria-label={`Vendor for ${line.description}`}
                        value={line.vendor}
                        onChange={(event) => updateBudgetLine(tournament.id, line.id, { vendor: event.target.value })}
                        className="h-8 min-w-[130px] border-transparent bg-transparent px-2 hover:border-border"
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-danger hover:bg-danger-surface hover:text-danger"
                        onClick={() => setPendingDelete(line)}
                        aria-label={`Delete ${line.description}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {lines.length > 0 ? (
            <div className="flex items-center justify-between border-t border-border bg-surface-subtle px-4 py-3">
              <span className="font-label text-label-md text-on-surface-muted">Total Estimated Cost</span>
              <span className="font-title text-title-md tabular-nums text-on-surface">{formatINR(totals.total)}</span>
            </div>
          ) : null}
        </Card>

        <aside className="space-y-5">
          <Card className="p-5">
            <h2 className="border-b border-border pb-3 font-headline text-headline-sm text-on-surface">Financial Summary</h2>
            <div className="mt-4 space-y-2.5 text-body-md">
              {groupTotals.map((group) => (
                <div key={group.label} className="flex items-center justify-between gap-3">
                  <span className="text-on-surface-muted">{group.label}</span>
                  <span className="font-medium tabular-nums text-on-surface">{formatINR(group.total)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between gap-3 border-t border-border pt-2.5 font-title text-title-md text-on-surface">
                <span>Total Estimated Cost</span>
                <span className="tabular-nums">{formatINR(totals.total)}</span>
              </div>
            </div>

            <div className="mt-5 space-y-2 rounded border border-border bg-surface-subtle p-4">
              <label htmlFor="selling-price" className="font-label text-label-md text-on-surface">
                Negotiated Customer Price (₹)
              </label>
              <Input
                id="selling-price"
                type="number"
                min={0}
                step={1000}
                value={sellingPrice}
                onChange={(event) => setSellingPrice(Number(event.target.value))}
                className="font-headline text-headline-sm tabular-nums"
              />
              <p className="text-body-sm text-on-surface-subtle">Owner-adjusted final selling price</p>
            </div>

            <div className="mt-4 space-y-2 rounded border border-success/30 bg-success-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-md text-on-success-surface">Expected Profit</span>
                <span className={`font-headline text-headline-md tabular-nums ${expectedProfit >= 0 ? "text-on-success-surface" : "text-danger"}`}>
                  {formatINR(expectedProfit)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-sm text-on-success-surface">Expected Profit Margin</span>
                <span className="font-title text-title-sm tabular-nums text-on-success-surface">
                  {formatPercent(percentOf(expectedProfit, sellingPrice || 1))}
                </span>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="font-headline text-headline-sm text-on-surface">Baseline Snapshot</h2>
            <dl className="mt-3 space-y-2 text-body-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-muted">Tournament</dt>
                <dd className="text-right text-on-surface">{tournament.code}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-muted">Cost lines</dt>
                <dd className="tabular-nums text-on-surface">{lines.length}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-muted">Actual expenses</dt>
                <dd className="tabular-nums text-warning">{formatINR(tournament.actualExpenses)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-muted">Variance vs baseline</dt>
                <dd className={`tabular-nums ${tournament.actualExpenses > totals.total ? "text-danger" : "text-success"}`}>
                  {formatINR(tournament.actualExpenses - totals.total, { signed: true })}
                </dd>
              </div>
            </dl>
            <Button variant="secondary" size="sm" className="mt-4 w-full" onClick={() => setAddOpen(true)}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add another cost line
            </Button>
          </Card>
        </aside>
      </div>

      <Drawer
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Add Cost Line"
        description={`${tournament.code} • ${tournament.name}`}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit(submitLine)}>Add Cost Line</Button>
          </>
        }
      >
        <form className="space-y-4" onSubmit={handleSubmit(submitLine)} noValidate>
          <FormField label="Description" htmlFor="budget-desc" error={errors.description?.message} required>
            <Input id="budget-desc" placeholder="e.g. 12x8 ft LED Screen (5 Days)" invalid={!!errors.description} {...register("description")} />
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Category" htmlFor="budget-category" error={errors.category?.message} required>
              <Select id="budget-category" invalid={!!errors.category} {...register("category")}>
                {budgetCategories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="Vendor / Staff" htmlFor="budget-vendor" error={errors.vendor?.message} optional>
              <Input id="budget-vendor" placeholder="Vendor or in-house crew" {...register("vendor")} />
            </FormField>
            <FormField label="Quantity" htmlFor="budget-qty" error={errors.qty?.message} required>
              <Input id="budget-qty" type="number" min={0.01} step={1} invalid={!!errors.qty} {...register("qty")} />
            </FormField>
            <FormField label="Unit Cost (₹)" htmlFor="budget-unit-cost" error={errors.unitCost?.message} required>
              <Input id="budget-unit-cost" type="number" min={0} step={100} invalid={!!errors.unitCost} {...register("unitCost")} />
            </FormField>
          </div>
          <p className="rounded border border-border bg-surface-subtle px-3 py-2 text-body-sm text-on-surface-muted">
            New baseline total:{" "}
            <span className="font-title text-title-sm tabular-nums text-on-surface">
              {formatINR(totals.total)} currently planned
            </span>
          </p>
        </form>
      </Drawer>

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title="Delete cost line"
        description={
          pendingDelete
            ? `Remove “${pendingDelete.description}” (${formatINR(budgetLineTotal(pendingDelete))}) from this budget?`
            : ""
        }
        confirmLabel="Delete line"
        destructive
        onConfirm={() => {
          if (!pendingDelete) return;
          deleteBudgetLine(tournament.id, pendingDelete.id);
          toast.success("Cost line removed", { description: pendingDelete.description });
          setPendingDelete(null);
        }}
      />
    </>
  );
}
