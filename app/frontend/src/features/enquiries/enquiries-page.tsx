"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import type { ColumnDef } from "@tanstack/react-table";
import { Eye, Mail, Plus, Trophy, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/providers/demo-store";
import { formatINR } from "@/lib/currency";
import { formatDate } from "@/lib/dates";
import { enquirySchema, formResolver, type EnquiryFormValues } from "@/lib/validation";
import type { Enquiry, EnquiryStatus } from "@/types";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/shared/data-table";
import { SearchInput } from "@/components/shared/search-input";
import { FilterDropdown } from "@/components/shared/filter-dropdown";
import { Drawer, ConfirmDialog } from "@/components/ui/dialog";
import { FormField } from "@/components/shared/form-field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { PageHeader } from "@/components/shared/page-header";

const statuses: EnquiryStatus[] = [
  "New",
  "Contacted",
  "Requirements Discussion",
  "Budget Preparation",
  "Quotation Sent",
  "Converted",
  "Lost",
];

const emptyDefaults: EnquiryFormValues = {
  tournamentName: "",
  organizer: "",
  contactPerson: "",
  phone: "",
  email: "",
  sport: "Cricket",
  eventDate: "2027-01-15",
  city: "",
  estimatedBudget: 100000,
  services: "",
  notes: "",
};

export function EnquiriesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data, addEnquiry, updateEnquiry, convertEnquiry } = useDemoStore();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sportFilter, setSportFilter] = useState("all");
  const [addOpen, setAddOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [convertTarget, setConvertTarget] = useState<Enquiry | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EnquiryFormValues>({
    resolver: formResolver(enquirySchema),
    defaultValues: emptyDefaults,
  });

  useEffect(() => {
    if (searchParams.get("action") === "add") setAddOpen(true);
  }, [searchParams]);

  const selected = data.enquiries.find((enquiry) => enquiry.id === selectedId) ?? null;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.enquiries.filter((enquiry) => {
      const matchesQuery =
        !query ||
        `${enquiry.id} ${enquiry.tournamentName} ${enquiry.organizer} ${enquiry.contactPerson} ${enquiry.city} ${enquiry.phone}`
          .toLowerCase()
          .includes(query);
      const matchesStatus = statusFilter === "all" || enquiry.status === statusFilter;
      const matchesSport = sportFilter === "all" || enquiry.sport === sportFilter;
      return matchesQuery && matchesStatus && matchesSport;
    });
  }, [data.enquiries, search, statusFilter, sportFilter]);

  const onSubmit = (values: EnquiryFormValues) => {
    const enquiry = addEnquiry({
      tournamentName: values.tournamentName,
      organizer: values.organizer,
      contactPerson: values.contactPerson,
      phone: values.phone,
      email: values.email,
      sport: values.sport,
      eventDate: values.eventDate,
      city: values.city,
      services: values.services
        .split(",")
        .map((service) => service.trim())
        .filter(Boolean),
      estimatedBudget: values.estimatedBudget,
      status: "New",
      notes: values.notes ?? "",
    });
    toast.success(`${enquiry.id} added`, { description: enquiry.tournamentName });
    reset(emptyDefaults);
    setAddOpen(false);
  };

  const handleConvert = () => {
    if (!convertTarget) return;
    convertEnquiry(convertTarget.id);
    toast.success("Enquiry converted", {
      description: `${convertTarget.tournamentName} is ready to be created as a tournament.`,
    });
    router.push(`/tournaments/new?enquiry=${convertTarget.id}`);
    setSelectedId(null);
    setConvertTarget(null);
  };

  const columns = useMemo<ColumnDef<Enquiry, unknown>[]>(
    () => [
      {
        accessorKey: "id",
        header: "Enquiry ID",
        cell: ({ row }) => <span className="font-mono text-mono-sm text-on-surface-muted">{row.original.id}</span>,
        meta: { searchValue: (row) => row.id },
      },
      {
        accessorKey: "tournamentName",
        header: "Tournament & Organizer",
        cell: ({ row }) => (
          <div className="min-w-[220px]">
            <p className="font-title text-title-sm text-on-surface">{row.original.tournamentName}</p>
            <p className="text-body-sm text-on-surface-subtle">
              {row.original.contactPerson} • {row.original.organizer}
            </p>
          </div>
        ),
        meta: { searchValue: (row) => `${row.tournamentName} ${row.organizer}` },
      },
      {
        accessorKey: "phone",
        header: "Contact",
        cell: ({ row }) => (
          <div>
            <p className="text-body-sm tabular-nums text-on-surface">{row.original.phone}</p>
            <p className="text-body-sm text-on-surface-subtle">{row.original.email}</p>
          </div>
        ),
        meta: { searchValue: (row) => `${row.phone} ${row.email}` },
      },
      {
        accessorKey: "eventDate",
        header: "Event Date & Location",
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-body-sm text-on-surface-muted">
            {formatDate(row.original.eventDate)} • {row.original.city}
          </span>
        ),
      },
      {
        accessorKey: "services",
        header: "Expected Services",
        cell: ({ row }) => (
          <span className="block max-w-[190px] text-body-sm text-on-surface">{row.original.services.join(", ")}</span>
        ),
        meta: { searchValue: (row) => row.services.join(" ") },
      },
      {
        accessorKey: "estimatedBudget",
        header: "Est. Budget",
        cell: ({ row }) => (
          <span className="font-title text-title-sm tabular-nums text-on-surface">{formatINR(row.original.estimatedBudget)}</span>
        ),
        meta: { align: "right" },
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => {
          const convertedTournament = data.tournaments.find((tournament) => tournament.name === row.original.tournamentName);
          return (
            <div className="flex items-center justify-end gap-2 whitespace-nowrap">
              <button
                type="button"
                onClick={() => setSelectedId(row.original.id)}
                className="inline-flex items-center gap-1 font-label text-label-md text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Inspect
              </button>
              {row.original.status === "Converted" ? (
                convertedTournament ? (
                  <Button asChild size="sm" variant="secondary">
                    <Link href={`/tournaments/${convertedTournament.code}`}>View Tournament</Link>
                  </Button>
                ) : (
                  <span className="font-label text-label-md text-on-surface-subtle">Converted</span>
                )
              ) : (
                <Button size="sm" variant="subtle" onClick={() => setConvertTarget(row.original)}>
                  Convert
                </Button>
              )}
            </div>
          );
        },
        meta: { align: "right" },
      },
    ],
    [data.tournaments],
  );

  return (
    <>
      <PageHeader
        title="Enquiry Pipeline"
        description="Qualify inbound tournament enquiries and convert the right ones into production projects."
        actions={
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Add Enquiry
          </Button>
        }
      />

      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Filter by ID, tournament, city..."
            className="w-full sm:w-64"
          />
          <FilterDropdown
            ariaLabel="Filter by status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { label: `All Statuses (${data.enquiries.length})`, value: "all" },
              ...statuses.map((status) => ({ label: status, value: status })),
            ]}
          />
          <FilterDropdown
            ariaLabel="Filter by sport"
            value={sportFilter}
            onChange={setSportFilter}
            options={[
              { label: "All Sports", value: "all" },
              { label: "Cricket", value: "Cricket" },
              { label: "Box Cricket", value: "Box Cricket" },
              { label: "Pickleball", value: "Pickleball" },
            ]}
          />
        </div>
        <span className="text-body-sm text-on-surface-subtle tabular-nums">
          {filtered.length} of {data.enquiries.length} enquiries
        </span>
      </Card>

      <DataTable
        columns={columns}
        data={filtered}
        initialPageSize={10}
        emptyTitle="No enquiries match these filters"
        emptyDescription="Adjust the status, sport or search query, or create a new enquiry."
        emptyAction={
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Add Enquiry
          </Button>
        }
      />

      <Drawer
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Add Enquiry"
        description="Capture the organizer brief before preparing a quotation."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit(onSubmit)} disabled={isSubmitting}>
              Save Enquiry
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField label="Tournament name" htmlFor="enq-name" error={errors.tournamentName?.message} required>
            <Input id="enq-name" placeholder="e.g. Surat Night Box Cricket Fiesta" invalid={!!errors.tournamentName} {...register("tournamentName")} />
          </FormField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Organizer" htmlFor="enq-organizer" error={errors.organizer?.message} required>
              <Input id="enq-organizer" placeholder="Company / club" invalid={!!errors.organizer} {...register("organizer")} />
            </FormField>
            <FormField label="Contact person" htmlFor="enq-contact" error={errors.contactPerson?.message} required>
              <Input id="enq-contact" placeholder="Full name" invalid={!!errors.contactPerson} {...register("contactPerson")} />
            </FormField>
            <FormField label="Phone number" htmlFor="enq-phone" error={errors.phone?.message} required>
              <Input id="enq-phone" type="tel" placeholder="+91 98250 44120" invalid={!!errors.phone} {...register("phone")} />
            </FormField>
            <FormField label="Email address" htmlFor="enq-email" error={errors.email?.message} required>
              <Input id="enq-email" type="email" placeholder="name@organizer.in" invalid={!!errors.email} {...register("email")} />
            </FormField>
            <FormField label="Sport" htmlFor="enq-sport" error={errors.sport?.message} required>
              <Select id="enq-sport" {...register("sport")}>
                <option>Cricket</option>
                <option>Box Cricket</option>
                <option>Pickleball</option>
                <option>Other Sports</option>
              </Select>
            </FormField>
            <FormField label="Event date" htmlFor="enq-date" error={errors.eventDate?.message} required>
              <Input id="enq-date" type="date" invalid={!!errors.eventDate} {...register("eventDate")} />
            </FormField>
            <FormField label="City" htmlFor="enq-city" error={errors.city?.message} required>
              <Input id="enq-city" placeholder="Surat" invalid={!!errors.city} {...register("city")} />
            </FormField>
            <FormField label="Estimated budget (₹)" htmlFor="enq-budget" error={errors.estimatedBudget?.message} required>
              <Input id="enq-budget" type="number" min={0} step={1000} invalid={!!errors.estimatedBudget} {...register("estimatedBudget")} />
            </FormField>
          </div>
          <FormField
            label="Expected services"
            htmlFor="enq-services"
            error={errors.services?.message}
            hint="Separate services with commas."
            required
          >
            <Input
              id="enq-services"
              placeholder="Ball Tracking, LED Screen, Live YT"
              invalid={!!errors.services}
              {...register("services")}
            />
          </FormField>
          <FormField label="Internal notes" htmlFor="enq-notes" error={errors.notes?.message} optional>
            <Textarea id="enq-notes" placeholder="Requirements, constraints, decision makers…" {...register("notes")} />
          </FormField>
        </form>
      </Drawer>

      <Drawer
        open={!!selected}
        onOpenChange={(open) => setSelectedId(open ? selectedId : null)}
        title={selected ? selected.tournamentName : "Enquiry detail"}
        description={selected ? `${selected.id} • ${selected.organizer}` : undefined}
        size="md"
        footer={
          selected ? (
            <>
              <Button variant="secondary" onClick={() => setSelectedId(null)}>
                Close
              </Button>
              {selected.status === "Converted" ? (
                <Button disabled>
                  <Trophy className="h-4 w-4" aria-hidden="true" /> Converted
                </Button>
              ) : (
                <Button onClick={() => setConvertTarget(selected)}>
                  <Trophy className="h-4 w-4" aria-hidden="true" /> Convert to Tournament
                </Button>
              )}
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <StatusBadge status={selected.status} />
              <span className="font-title text-title-sm tabular-nums text-on-surface">
                {formatINR(selected.estimatedBudget)}
              </span>
            </div>
            <dl className="grid grid-cols-1 gap-4 text-body-sm sm:grid-cols-2">
              <Detail label="Contact person" value={selected.contactPerson} />
              <Detail label="Sport" value={selected.sport} />
              <Detail label="Phone" value={selected.phone} />
              <Detail label="Email" value={selected.email} />
              <Detail label="Event date" value={formatDate(selected.eventDate)} />
              <Detail label="City" value={selected.city} />
              <Detail label="Received" value={formatDate(selected.createdAt)} />
            </dl>
            <div>
              <p className="font-label text-label-md text-on-surface-muted">Expected services</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {selected.services.map((service) => (
                  <span key={service} className="rounded bg-accent-surface px-2 py-1 font-label text-label-md text-on-accent-surface">
                    {service}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <p className="font-label text-label-md text-on-surface-muted">Notes</p>
              <p className="mt-1 rounded border border-border bg-surface-subtle p-3 text-body-sm text-on-surface-muted">
                {selected.notes || "No notes captured yet."}
              </p>
            </div>
            <FormField label="Update status" htmlFor="enq-status">
              <Select
                id="enq-status"
                value={selected.status}
                onChange={(event) => {
                  updateEnquiry(selected.id, { status: event.target.value as EnquiryStatus });
                  toast.success("Enquiry status updated", { description: `${selected.id} → ${event.target.value}` });
                }}
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={!!convertTarget}
        onOpenChange={(open) => setConvertTarget(open ? convertTarget : null)}
        title="Convert enquiry to tournament?"
        description={
          convertTarget
            ? `${convertTarget.tournamentName} will be marked as converted and a pre-filled tournament form will open. You can review all details before saving.`
            : ""
        }
        confirmLabel="Convert & Continue"
        onConfirm={handleConvert}
      />

      <div className="flex items-center gap-2 rounded-md border border-border bg-surface px-4 py-3 text-body-sm text-on-surface-subtle shadow-sm">
        <Mail className="h-4 w-4" aria-hidden="true" />
        <span>
          {data.enquiries.filter((item) => item.status === "New").length} new enquiries need qualification. Converted enquiries open the
          tournament workspace with organizer details pre-filled.
        </span>
        <UserPlus className="ml-auto hidden h-4 w-4 sm:block" aria-hidden="true" />
      </div>
    </>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-label text-label-md text-on-surface-muted">{label}</dt>
      <dd className="mt-0.5 text-body-sm text-on-surface">{value}</dd>
    </div>
  );
}
