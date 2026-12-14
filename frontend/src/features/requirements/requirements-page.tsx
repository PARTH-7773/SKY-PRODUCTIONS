"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import {
  Camera,
  ClipboardList,
  MonitorPlay,
  Pencil,
  Plus,
  Save,
  Send,
  Trash2,
  Truck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/providers/demo-store";
import { formResolver, requirementSchema, type RequirementFormValues } from "@/lib/validation";
import { requirementTotal, requirementTotals } from "@/lib/selectors";
import { formatINR } from "@/lib/currency";
import type { Requirement, RequirementCategory } from "@/types";
import { PageHeader } from "@/components/shared/page-header";
import { FormField } from "@/components/shared/form-field";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog, Drawer } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const categories: { value: RequirementCategory; label: string; short: string; icon: typeof Camera }[] = [
  { value: "A. Cameras", label: "Camera Requirements", short: "A. Cameras", icon: Camera },
  { value: "B. LED Screens", label: "LED Screen Requirements", short: "B. LED Screens", icon: MonitorPlay },
  { value: "C. Audio", label: "Audio Requirements", short: "C. Audio", icon: MonitorPlay },
  { value: "D. Live Streaming", label: "Live Streaming Requirements", short: "D. Live Streaming", icon: Send },
  { value: "E. Live Scoring", label: "Live Scoring Requirements", short: "E. Live Scoring", icon: ClipboardList },
  { value: "F. Umpires", label: "Umpires", short: "F. Umpires", icon: Users },
  { value: "G. Manpower", label: "Manpower", short: "G. Manpower", icon: Users },
  { value: "H. Logistics", label: "Logistics", short: "H. Logistics", icon: Truck },
];

const defaults: RequirementFormValues = {
  category: "A. Cameras",
  item: "",
  specifications: "",
  qty: 1,
  unit: "Unit",
  unitCost: 0,
  source: "Owned",
  approval: "Pending",
  notes: "",
};

export function RequirementsPage() {
  const searchParams = useSearchParams();
  const { data, addRequirement, updateRequirement, deleteRequirement } = useDemoStore();
  const [selectedId, setSelectedId] = useState(
    searchParams.get("tournament") ?? data.tournaments[0]?.id ?? "",
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Requirement | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Requirement | null>(null);

  useEffect(() => {
    const tournament = searchParams.get("tournament");
    if (tournament) setSelectedId(tournament);
  }, [searchParams]);

  const tournament = data.tournaments.find((item) => item.id === selectedId) ?? data.tournaments[0];
  const requirements = useMemo(
    () => data.requirements.filter((item) => item.tournamentId === tournament?.id),
    [data.requirements, tournament?.id],
  );
  const totals = requirementTotals(requirements);
  const pendingCount = requirements.filter((item) => item.approval === "Pending").length;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RequirementFormValues>({
    resolver: formResolver(requirementSchema),
    defaultValues: defaults,
  });

  const openAdd = (category?: RequirementCategory) => {
    setEditing(null);
    reset({ ...defaults, category: category ?? "A. Cameras" });
    setDrawerOpen(true);
  };

  const openEdit = (requirement: Requirement) => {
    setEditing(requirement);
    reset({
      category: requirement.category,
      item: requirement.item,
      specifications: requirement.specifications,
      qty: requirement.qty,
      unit: requirement.unit,
      unitCost: requirement.unitCost,
      source: requirement.source,
      approval: requirement.approval,
      notes: requirement.notes,
    });
    setDrawerOpen(true);
  };

  const submit = (values: RequirementFormValues) => {
    if (!tournament) return;
    if (editing) {
      updateRequirement(editing.id, values);
      toast.success("Requirement updated", { description: `${values.item} saved.` });
    } else {
      addRequirement({
        ...values,
        id: "",
        tournamentId: tournament.id,
      });
      toast.success("Requirement added", { description: `${values.item} added to ${tournament.code}.` });
    }
    setDrawerOpen(false);
  };

  const grouped = categories.map((category) => ({
    ...category,
    items: requirements.filter((requirement) => requirement.category === category.value),
  }));

  if (!tournament) {
    return (
      <Card>
        <EmptyState
          title="No tournaments available"
          description="Create a tournament before planning technical requirements."
          icon={ClipboardList}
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
        title="Technical Requirements Planner"
        description="Build the equipment, crew and logistics plan per tournament, then submit it for owner approval."
        actions={
          <>
            <Button variant="secondary" onClick={() => toast.success("Planner draft saved locally", { description: `${tournament.code} requirements saved.` })}>
              <Save className="h-4 w-4" aria-hidden="true" /> Save Draft
            </Button>
            <Button
              onClick={() =>
                toast.success("Submitted for approval", {
                  description: `${pendingCount} pending line${pendingCount === 1 ? "" : "s"} sent to Rajesh Patel.`,
                })
              }
            >
              <Send className="h-4 w-4" aria-hidden="true" /> Submit for Approval
            </Button>
          </>
        }
      />

      <Card className="flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2">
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
          </label>
          {pendingCount > 0 ? (
            <StatusBadge status="Owner Approval Pending" label={`${pendingCount} line${pendingCount === 1 ? "" : "s"} pending`} />
          ) : (
            <StatusBadge status="Approved" label="All lines approved" />
          )}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="text-right">
            <span className="block text-body-sm text-on-surface-subtle">Total Estimated Cost</span>
            <span className="font-headline text-headline-sm tabular-nums text-on-surface">{formatINR(totals.total)}</span>
          </div>
          <Button onClick={() => openAdd()}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Add Requirement
          </Button>
        </div>
      </Card>

      <nav aria-label="Requirement categories" className="flex flex-wrap items-center gap-2">
        {grouped.map((category) => (
          <a
            key={category.value}
            href={`#req-${category.short.split(".")[0].toLowerCase()}`}
            className="rounded-full border border-border bg-surface px-3 py-1.5 font-label text-label-md text-on-surface transition-colors hover:border-accent hover:bg-accent-surface hover:text-on-accent-surface"
          >
            {category.short} ({category.items.length})
          </a>
        ))}
      </nav>

      <Card id="req-a" className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>A. Camera Requirements</CardTitle>
            <p className="mt-0.5 text-body-sm text-on-surface-subtle">Primary, tracking and standalone camera feeds</p>
          </div>
          <span className="font-title text-title-sm tabular-nums text-on-surface">
            Subtotal: {formatINR(grouped[0].items.reduce((total, item) => total + requirementTotal(item), 0))}
          </span>
        </CardHeader>
        {grouped[0].items.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Item</TableHead>
                <TableHead>Specifications & Coverage</TableHead>
                <TableHead className="text-right">Qty / Unit</TableHead>
                <TableHead>Source</TableHead>
                <TableHead className="text-right">Est. Cost</TableHead>
                <TableHead>Approval</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {grouped[0].items.map((requirement) => (
                <TableRow key={requirement.id}>
                  <TableCell className="font-title text-title-sm text-on-surface">{requirement.item}</TableCell>
                  <TableCell className="max-w-md text-body-sm text-on-surface-muted">{requirement.specifications}</TableCell>
                  <TableCell className="whitespace-nowrap text-right text-body-sm tabular-nums">
                    {requirement.qty} {requirement.unit}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={requirement.source} shape="square" />
                  </TableCell>
                  <TableCell className="text-right font-title text-title-sm tabular-nums">{formatINR(requirementTotal(requirement))}</TableCell>
                  <TableCell>
                    <StatusBadge status={requirement.approval} />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon-sm" onClick={() => openEdit(requirement)} aria-label={`Edit ${requirement.item}`}>
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-danger hover:bg-danger-surface hover:text-danger"
                        onClick={() => setPendingDelete(requirement)}
                        aria-label={`Delete ${requirement.item}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState
            title="No camera requirements yet"
            description="Add the camera plan for this tournament."
            icon={Camera}
            action={
              <Button size="sm" onClick={() => openAdd("A. Cameras")}>
                <Plus className="h-4 w-4" aria-hidden="true" /> Add camera
              </Button>
            }
          />
        )}
      </Card>

      <section aria-label="Other requirement categories" className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {grouped.slice(1).map((category) => {
          const Icon = category.icon;
          const subtotal = category.items.reduce((total, item) => total + requirementTotal(item), 0);
          return (
            <Card key={category.value} id={`req-${category.short.split(".")[0].toLowerCase()}`} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded bg-accent-surface text-accent">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">{category.short}</h2>
                    <p className="text-body-sm text-on-surface-subtle">{category.label}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-title text-title-sm tabular-nums text-on-surface">{formatINR(subtotal)}</p>
                  <p className="text-body-sm text-on-surface-subtle">{category.items.length} lines</p>
                </div>
              </div>
              <div className="mt-3 flex-1 space-y-2.5">
                {category.items.length === 0 ? (
                  <p className="rounded border border-dashed border-border px-3 py-4 text-center text-body-sm text-on-surface-subtle">
                    No {category.short.toLowerCase()} captured.
                  </p>
                ) : (
                  category.items.map((requirement) => (
                    <div key={requirement.id} className="rounded border border-border bg-surface-subtle p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-title text-title-sm text-on-surface">{requirement.item}</p>
                          <p className="text-body-sm text-on-surface-muted">{requirement.specifications}</p>
                        </div>
                        <span className="shrink-0 font-title text-title-sm tabular-nums text-on-surface">
                          {formatINR(requirementTotal(requirement))}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={requirement.source} shape="square" />
                          <StatusBadge status={requirement.approval} />
                          <span className="text-body-sm text-on-surface-subtle">
                            {requirement.qty} {requirement.unit}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon-sm" onClick={() => openEdit(requirement)} aria-label={`Edit ${requirement.item}`}>
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-danger hover:bg-danger-surface hover:text-danger"
                            onClick={() => setPendingDelete(requirement)}
                            aria-label={`Delete ${requirement.item}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <Button variant="secondary" size="sm" className="mt-3 w-full" onClick={() => openAdd(category.value)}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add line
              </Button>
            </Card>
          );
        })}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface px-4 py-3 text-body-sm text-on-surface-muted shadow-sm">
        <span>
          {requirements.length} requirement lines across {grouped.filter((group) => group.items.length > 0).length} categories
        </span>
        <span className="font-title text-title-sm tabular-nums text-on-surface">
          Total estimated cost: {formatINR(totals.total)}
        </span>
      </div>

      <Drawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title={editing ? "Edit Requirement" : "Add Requirement"}
        description={`${tournament.code} • ${tournament.name}`}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit(submit)}>{editing ? "Save Changes" : "Add Requirement"}</Button>
          </>
        }
      >
        <form className="space-y-4" onSubmit={handleSubmit(submit)} noValidate>
          <FormField label="Category" htmlFor="req-category" error={errors.category?.message} required>
            <Select id="req-category" invalid={!!errors.category} {...register("category")}>
              {categories.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.short} — {category.label}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Item" htmlFor="req-item" error={errors.item?.message} required>
            <Input id="req-item" placeholder="e.g. Ball Tracking Camera" invalid={!!errors.item} {...register("item")} />
          </FormField>
          <FormField label="Specifications & Coverage" htmlFor="req-specs" error={errors.specifications?.message} required>
            <Textarea
              id="req-specs"
              placeholder="Frames per second, coverage area, operator requirement…"
              invalid={!!errors.specifications}
              {...register("specifications")}
            />
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Quantity" htmlFor="req-qty" error={errors.qty?.message} required>
              <Input id="req-qty" type="number" min={1} step={1} invalid={!!errors.qty} {...register("qty")} />
            </FormField>
            <FormField label="Unit" htmlFor="req-unit" error={errors.unit?.message} required>
              <Input id="req-unit" placeholder="Unit / Set / Day" invalid={!!errors.unit} {...register("unit")} />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Unit Cost (₹)" htmlFor="req-cost" error={errors.unitCost?.message} required>
              <Input id="req-cost" type="number" min={0} step={500} invalid={!!errors.unitCost} {...register("unitCost")} />
            </FormField>
            <FormField label="Source" htmlFor="req-source" error={errors.source?.message} required>
              <Select id="req-source" invalid={!!errors.source} {...register("source")}>
                <option>Owned</option>
                <option>Rented</option>
                <option>External</option>
              </Select>
            </FormField>
          </div>
          <FormField label="Approval" htmlFor="req-approval" error={errors.approval?.message}>
            <Select id="req-approval" invalid={!!errors.approval} {...register("approval")}>
              <option>Pending</option>
              <option>Approved</option>
              <option>Rejected</option>
            </Select>
          </FormField>
          <FormField label="Notes" htmlFor="req-notes" error={errors.notes?.message} optional>
            <Textarea id="req-notes" placeholder="Vendor confirmations, substitutions, constraints…" {...register("notes")} />
          </FormField>
          <p className="rounded border border-border bg-surface-subtle px-3 py-2 text-body-sm text-on-surface-muted">
            Estimated line cost:{" "}
            <span className="font-title text-title-sm tabular-nums text-on-surface">
              {formatINR(requirements.reduce((total, item) => total + requirementTotal(item), 0))} currently planned
            </span>
          </p>
        </form>
      </Drawer>

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title="Delete requirement line"
        description={
          pendingDelete
            ? `Remove “${pendingDelete.item}” from ${tournament.code}? This updates the estimated total immediately.`
            : ""
        }
        confirmLabel="Delete line"
        destructive
        onConfirm={() => {
          if (!pendingDelete) return;
          deleteRequirement(pendingDelete.id);
          toast.success("Requirement removed", { description: pendingDelete.item });
          setPendingDelete(null);
        }}
      />
    </>
  );
}
