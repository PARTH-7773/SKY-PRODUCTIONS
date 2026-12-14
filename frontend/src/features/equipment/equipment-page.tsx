"use client";

import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  CalendarDays,
  Package,
  Plus,
  Search,
  Settings2,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { useDemoStore } from "@/providers/demo-store";
import { equipmentSchema, formResolver, type EquipmentFormValues } from "@/lib/validation";
import { formatINR } from "@/lib/currency";
import { formatDateRange, todayInputValue } from "@/lib/dates";
import type { Equipment, EquipmentCondition } from "@/types";
import { PageHeader } from "@/components/shared/page-header";
import { SearchInput } from "@/components/shared/search-input";
import { FilterDropdown } from "@/components/shared/filter-dropdown";
import { StatCard } from "@/components/shared/stat-card";
import { FormField } from "@/components/shared/form-field";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Drawer, Modal } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const categories = [
  "Cameras",
  "Lenses",
  "Tripods",
  "LED Screens",
  "Audio Equipment",
  "Streaming Equipment",
  "Networking Equipment",
  "Accessories",
];

const conditions: EquipmentCondition[] = ["Good", "Fair", "Maintenance", "Damaged"];

const defaults: EquipmentFormValues = {
  name: "",
  category: "Cameras",
  ownership: "Company Owned",
  total: 1,
  assigned: 0,
  ratePerDay: 0,
  vendor: "",
  condition: "Good",
  maintenanceNote: "",
  notes: "",
};

export function EquipmentPage() {
  const { data, addEquipment, updateEquipment, allocateEquipment } = useDemoStore();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [ownership, setOwnership] = useState("all");
  const [addOpen, setAddOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [managedId, setManagedId] = useState<string | null>(null);
  const [details, setDetails] = useState({ condition: "Good" as EquipmentCondition, ratePerDay: 0, vendor: "", maintenanceNote: "", notes: "" });
  const [allocation, setAllocation] = useState({
    tournament: data.tournaments[0]?.name ?? "",
    qty: 1,
    from: todayInputValue(),
    to: todayInputValue(),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EquipmentFormValues>({
    resolver: formResolver(equipmentSchema),
    defaultValues: defaults,
  });

  const managed = data.equipment.find((item) => item.id === managedId) ?? null;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.equipment.filter((item) => {
      const matchesSearch =
        !query || `${item.id} ${item.name} ${item.category} ${item.vendor}`.toLowerCase().includes(query);
      const matchesCategory = category === "all" || item.category === category;
      const matchesOwnership = ownership === "all" || item.ownership === ownership;
      return matchesSearch && matchesCategory && matchesOwnership;
    });
  }, [category, data.equipment, ownership, search]);

  const totalUnits = data.equipment.reduce((total, item) => total + item.total, 0);
  const ownedUnits = data.equipment
    .filter((item) => item.ownership === "Company Owned")
    .reduce((total, item) => total + item.total, 0);
  const rentedUnits = data.equipment
    .filter((item) => item.ownership === "Rented")
    .reduce((total, item) => total + item.total, 0);
  const maintenanceCount = data.equipment.filter((item) => item.condition === "Maintenance").length;

  const openManage = (equipment: Equipment) => {
    setManagedId(equipment.id);
    setDetails({
      condition: equipment.condition,
      ratePerDay: equipment.ratePerDay,
      vendor: equipment.vendor,
      maintenanceNote: equipment.maintenanceNote,
      notes: equipment.notes,
    });
    setAllocation({
      tournament: data.tournaments[0]?.name ?? "",
      qty: 1,
      from: todayInputValue(),
      to: todayInputValue(),
    });
  };

  const saveDetails = () => {
    if (!managed) return;
    updateEquipment(managed.id, details);
    toast.success("Equipment updated", { description: managed.name });
  };

  const allocate = () => {
    if (!managed) return;
    if (allocation.qty < 1) {
      toast.error("Quantity must be at least 1");
      return;
    }
    if (allocation.qty > managed.available) {
      toast.error("Not enough units available", { description: `${managed.available} available for ${managed.name}.` });
      return;
    }
    if (allocation.to < allocation.from) {
      toast.error("Return date cannot be before allocation date");
      return;
    }
    allocateEquipment(managed.id, allocation);
    toast.success("Equipment allocated", {
      description: `${allocation.qty} × ${managed.name} reserved for ${allocation.tournament}.`,
    });
    setAllocation({ ...allocation, qty: 1 });
  };

  const submitAdd = (values: EquipmentFormValues) => {
    const available = Math.max(0, values.total - values.assigned);
    addEquipment({
      name: values.name,
      category: values.category,
      ownership: values.ownership,
      total: values.total,
      available,
      assigned: Math.min(values.assigned, values.total),
      condition: values.condition,
      maintenanceNote: values.maintenanceNote ?? "",
      ratePerDay: values.ratePerDay,
      vendor: values.vendor ?? "",
      purchasedOn: todayInputValue(),
      notes: values.notes ?? "",
      allocations: [],
    });
    toast.success("Equipment added", { description: `${values.name} added to inventory.` });
    reset(defaults);
    setAddOpen(false);
  };

  const columns = useMemo<ColumnDef<Equipment, unknown>[]>(
    () => [
      {
        accessorKey: "code",
        header: "Equip ID",
        cell: ({ row }) => <span className="font-mono text-mono-sm text-on-surface-muted">{row.original.code}</span>,
        meta: { searchValue: (row) => row.code },
      },
      {
        accessorKey: "name",
        header: "Equipment Name",
        cell: ({ row }) => (
          <div className="min-w-[220px]">
            <p className="font-title text-title-sm text-on-surface">{row.original.name}</p>
            <p className="text-body-sm text-on-surface-subtle">
              {row.original.vendor || "In-house inventory"} • {formatINR(row.original.ratePerDay)}/day
            </p>
          </div>
        ),
      },
      { accessorKey: "category", header: "Category" },
      {
        accessorKey: "ownership",
        header: "Ownership",
        cell: ({ row }) => <StatusBadge status={row.original.ownership} />,
      },
      {
        accessorKey: "total",
        header: "Total",
        cell: ({ row }) => <span className="text-body-md tabular-nums">{row.original.total}</span>,
        meta: { align: "right" },
      },
      {
        accessorKey: "available",
        header: "Available",
        cell: ({ row }) => (
          <span className={row.original.available > 0 ? "font-medium text-success" : "font-medium text-danger"}>
            {row.original.available}
          </span>
        ),
        meta: { align: "right" },
      },
      {
        accessorKey: "assigned",
        header: "Assigned",
        cell: ({ row }) => <span className="text-body-md tabular-nums">{row.original.assigned}</span>,
        meta: { align: "right" },
      },
      {
        accessorKey: "condition",
        header: "Condition",
        cell: ({ row }) => (
          <div className="space-y-1">
            <StatusBadge status={row.original.condition} />
            {row.original.maintenanceNote ? (
              <p className="max-w-[180px] text-body-sm text-on-surface-subtle">{row.original.maintenanceNote}</p>
            ) : null}
          </div>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <Button variant="link" size="sm" className="h-auto px-0" onClick={() => openManage(row.original)}>
            Manage
          </Button>
        ),
        meta: { align: "right" },
      },
    ],
    // openManage only uses stable setters plus current store data captured at call time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const allocations = data.equipment
    .flatMap((item) =>
      item.allocations.map((entry) => ({
        ...entry,
        equipmentName: item.name,
        equipmentCode: item.code,
      })),
    )
    .sort((a, b) => a.from.localeCompare(b.from));

  return (
    <>
      <PageHeader
        title="Equipment & Inventory"
        description="Track owned and rented production units, availability, condition and tournament allocations."
        actions={
          <>
            <Button variant="secondary" onClick={() => setCalendarOpen(true)}>
              <CalendarDays className="h-4 w-4" aria-hidden="true" /> Availability Calendar
            </Button>
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Add Equipment
            </Button>
          </>
        }
      />

      <section aria-label="Inventory summary" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Inventory Units" value={totalUnits} icon={Package} />
        <StatCard label="Company Owned" value={ownedUnits} tone="accent" />
        <StatCard label="Currently Rented In" value={rentedUnits} tone="warning" />
        <StatCard label="In Maintenance" value={maintenanceCount} tone="danger" icon={Wrench} />
      </section>

      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <FilterDropdown
            ariaLabel="Filter by category"
            value={category}
            onChange={setCategory}
            options={[
              { label: `All Categories (${categories.length})`, value: "all" },
              ...categories.map((item) => ({ label: item, value: item })),
            ]}
          />
          <FilterDropdown
            ariaLabel="Filter by ownership"
            value={ownership}
            onChange={setOwnership}
            options={[
              { label: "All Ownership Types", value: "all" },
              { label: "Company Owned", value: "Company Owned" },
              { label: "Rented", value: "Rented" },
            ]}
          />
        </div>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search equipment ID or name..."
          className="w-full sm:w-72"
        />
      </Card>

      <DataTable
        columns={columns}
        data={filtered}
        initialPageSize={10}
        emptyTitle="No equipment matches these filters"
        emptyDescription="Try a different category, ownership type or search query."
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-body-sm text-on-surface-muted">
            <span className="inline-flex items-center gap-1.5">
              <Search className="h-3.5 w-3.5" aria-hidden="true" /> {filtered.length} of {data.equipment.length} inventory lines
            </span>
            <span className="tabular-nums">
              {filtered.reduce((total, item) => total + item.available, 0)} units available •{" "}
              {filtered.reduce((total, item) => total + item.assigned, 0)} assigned
            </span>
          </div>
        }
      />

      <Drawer
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Add Equipment"
        description="Register a new owned or rented production unit."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit(submitAdd)}>Add Equipment</Button>
          </>
        }
      >
        <form className="space-y-4" onSubmit={handleSubmit(submitAdd)} noValidate>
          <FormField label="Equipment Name" htmlFor="eqp-name" error={errors.name?.message} required>
            <Input id="eqp-name" placeholder="e.g. Sony FX6 Cinema Camera" invalid={!!errors.name} {...register("name")} />
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Category" htmlFor="eqp-category" error={errors.category?.message} required>
              <Select id="eqp-category" invalid={!!errors.category} {...register("category")}>
                {categories.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </Select>
            </FormField>
            <FormField label="Ownership" htmlFor="eqp-ownership" error={errors.ownership?.message} required>
              <Select id="eqp-ownership" invalid={!!errors.ownership} {...register("ownership")}>
                <option>Company Owned</option>
                <option>Rented</option>
              </Select>
            </FormField>
            <FormField label="Total Units" htmlFor="eqp-total" error={errors.total?.message} required>
              <Input id="eqp-total" type="number" min={1} invalid={!!errors.total} {...register("total")} />
            </FormField>
            <FormField label="Currently Assigned" htmlFor="eqp-assigned" error={errors.assigned?.message} required>
              <Input id="eqp-assigned" type="number" min={0} invalid={!!errors.assigned} {...register("assigned")} />
            </FormField>
            <FormField label="Rate per Day (₹)" htmlFor="eqp-rate" error={errors.ratePerDay?.message} required>
              <Input id="eqp-rate" type="number" min={0} step={100} invalid={!!errors.ratePerDay} {...register("ratePerDay")} />
            </FormField>
            <FormField label="Condition" htmlFor="eqp-condition" error={errors.condition?.message} required>
              <Select id="eqp-condition" invalid={!!errors.condition} {...register("condition")}>
                {conditions.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </Select>
            </FormField>
          </div>
          <FormField label="Vendor" htmlFor="eqp-vendor" error={errors.vendor?.message} optional>
            <Input id="eqp-vendor" placeholder="Rental or service vendor" {...register("vendor")} />
          </FormField>
          <FormField label="Maintenance Note" htmlFor="eqp-maintenance" error={errors.maintenanceNote?.message} optional>
            <Input id="eqp-maintenance" placeholder="Any repair or servicing detail" {...register("maintenanceNote")} />
          </FormField>
          <FormField label="Notes" htmlFor="eqp-notes" error={errors.notes?.message} optional>
            <Textarea id="eqp-notes" placeholder="Kit contents, insurance, handling instructions…" {...register("notes")} />
          </FormField>
        </form>
      </Drawer>

      <Modal
        open={calendarOpen}
        onOpenChange={setCalendarOpen}
        title="Equipment Availability Calendar"
        description="All scheduled tournament allocations across the inventory."
        size="xl"
        footer={
          <Button variant="secondary" onClick={() => setCalendarOpen(false)}>
            Close
          </Button>
        }
      >
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Equipment</TableHead>
              <TableHead>Tournament</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead>From</TableHead>
              <TableHead>To</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {allocations.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-body-sm text-on-surface-subtle">
                  No equipment allocations scheduled.
                </TableCell>
              </TableRow>
            ) : (
              allocations.map((entry) => (
                <TableRow key={`${entry.equipmentCode}-${entry.id}`}>
                  <TableCell>
                    <p className="font-title text-title-sm text-on-surface">{entry.equipmentName}</p>
                    <p className="font-mono text-mono-sm text-on-surface-subtle">{entry.equipmentCode}</p>
                  </TableCell>
                  <TableCell className="text-body-sm text-on-surface-muted">{entry.tournament}</TableCell>
                  <TableCell className="text-right tabular-nums">{entry.qty}</TableCell>
                  <TableCell className="whitespace-nowrap text-body-sm text-on-surface-muted">{formatDateRange(entry.from, entry.to)}</TableCell>
                  <TableCell className="whitespace-nowrap text-body-sm text-on-surface-muted">{entry.to}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Modal>

      <Drawer
        open={managed !== null}
        onOpenChange={(open) => !open && setManagedId(null)}
        title={managed ? managed.name : "Equipment"}
        description={managed ? `${managed.code} • ${managed.category} • ${managed.ownership}` : undefined}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setManagedId(null)}>
              Close
            </Button>
            <Button onClick={saveDetails}>
              <Settings2 className="h-4 w-4" aria-hidden="true" /> Save Details
            </Button>
          </>
        }
      >
        {managed ? (
          <div className="space-y-6">
            <section className="grid grid-cols-3 gap-3">
              <div className="rounded border border-border bg-surface-subtle p-3">
                <p className="font-label text-label-md text-on-surface-muted">Total units</p>
                <p className="font-headline text-headline-sm tabular-nums text-on-surface">{managed.total}</p>
              </div>
              <div className="rounded border border-border bg-surface-subtle p-3">
                <p className="font-label text-label-md text-on-surface-muted">Available</p>
                <p className="font-headline text-headline-sm tabular-nums text-success">{managed.available}</p>
              </div>
              <div className="rounded border border-border bg-surface-subtle p-3">
                <p className="font-label text-label-md text-on-surface-muted">Assigned</p>
                <p className="font-headline text-headline-sm tabular-nums text-warning">{managed.assigned}</p>
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="font-headline text-headline-sm text-on-surface">Inventory Details</h3>
              <div className="grid grid-cols-2 gap-4">
                <FormField label="Condition" htmlFor="manage-condition">
                  <Select
                    id="manage-condition"
                    value={details.condition}
                    onChange={(event) => setDetails({ ...details, condition: event.target.value as EquipmentCondition })}
                  >
                    {conditions.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </Select>
                </FormField>
                <FormField label="Rate per Day (₹)" htmlFor="manage-rate">
                  <Input
                    id="manage-rate"
                    type="number"
                    min={0}
                    value={details.ratePerDay}
                    onChange={(event) => setDetails({ ...details, ratePerDay: Number(event.target.value) })}
                  />
                </FormField>
              </div>
              <FormField label="Vendor" htmlFor="manage-vendor">
                <Input id="manage-vendor" value={details.vendor} onChange={(event) => setDetails({ ...details, vendor: event.target.value })} />
              </FormField>
              <FormField label="Maintenance note" htmlFor="manage-maintenance">
                <Input
                  id="manage-maintenance"
                  value={details.maintenanceNote}
                  onChange={(event) => setDetails({ ...details, maintenanceNote: event.target.value })}
                />
              </FormField>
              <FormField label="Notes" htmlFor="manage-notes">
                <Textarea id="manage-notes" value={details.notes} onChange={(event) => setDetails({ ...details, notes: event.target.value })} />
              </FormField>
            </section>

            <section className="space-y-3 rounded border border-border bg-surface-subtle p-4">
              <h3 className="font-headline text-headline-sm text-on-surface">Allocate to Tournament</h3>
              <p className="text-body-sm text-on-surface-subtle">
                {managed.available} unit{managed.available === 1 ? "" : "s"} available for allocation.
              </p>
              <FormField label="Tournament" htmlFor="alloc-tournament">
                <Select
                  id="alloc-tournament"
                  value={allocation.tournament}
                  onChange={(event) => setAllocation({ ...allocation, tournament: event.target.value })}
                >
                  {data.tournaments.map((item) => (
                    <option key={item.id} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <div className="grid grid-cols-3 gap-3">
                <FormField label="Quantity" htmlFor="alloc-qty">
                  <Input
                    id="alloc-qty"
                    type="number"
                    min={1}
                    max={managed.available}
                    value={allocation.qty}
                    onChange={(event) => setAllocation({ ...allocation, qty: Number(event.target.value) })}
                  />
                </FormField>
                <FormField label="From" htmlFor="alloc-from">
                  <Input id="alloc-from" type="date" value={allocation.from} onChange={(event) => setAllocation({ ...allocation, from: event.target.value })} />
                </FormField>
                <FormField label="To" htmlFor="alloc-to">
                  <Input id="alloc-to" type="date" value={allocation.to} onChange={(event) => setAllocation({ ...allocation, to: event.target.value })} />
                </FormField>
              </div>
              <Button onClick={allocate} disabled={managed.available === 0} className="w-full">
                <Plus className="h-4 w-4" aria-hidden="true" /> Reserve Units
              </Button>
            </section>

            <section className="space-y-2">
              <h3 className="font-headline text-headline-sm text-on-surface">Scheduled Allocations</h3>
              {managed.allocations.length === 0 ? (
                <p className="rounded border border-dashed border-border px-3 py-4 text-center text-body-sm text-on-surface-subtle">
                  No tournaments reserved yet.
                </p>
              ) : (
                <ul className="divide-y divide-border rounded border border-border">
                  {managed.allocations.map((entry) => (
                    <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
                      <span className="text-body-sm text-on-surface">{entry.tournament}</span>
                      <span className="text-body-sm tabular-nums text-on-surface-subtle">
                        {entry.qty} units • {formatDateRange(entry.from, entry.to)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
