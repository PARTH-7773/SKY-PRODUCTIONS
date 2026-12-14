"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { ArrowRight, CalendarDays, Grid2X2, Plus, Rows3, Trophy } from "lucide-react";
import { useDemoStore } from "@/providers/demo-store";
import { formatINR } from "@/lib/currency";
import { formatDateRange, daysUntil } from "@/lib/dates";
import type { Tournament, TournamentStatus } from "@/types";
import { DataTable } from "@/components/shared/data-table";
import { SearchInput } from "@/components/shared/search-input";
import { FilterDropdown } from "@/components/shared/filter-dropdown";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";

const statuses: TournamentStatus[] = [
  "Planning",
  "Quotation",
  "Confirmed",
  "In Progress",
  "Completed",
  "Postponed",
  "Cancelled",
];

export function TournamentsPage() {
  const router = useRouter();
  const { data } = useDemoStore();
  const [search, setSearch] = useState("");
  const [sport, setSport] = useState("all");
  const [status, setStatus] = useState("all");
  const [view, setView] = useState<"table" | "grid">("table");

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.tournaments.filter((tournament) => {
      const matchesSearch =
        !query ||
        `${tournament.code} ${tournament.name} ${tournament.organizer} ${tournament.city} ${tournament.venue}`
          .toLowerCase()
          .includes(query);
      const matchesSport = sport === "all" || tournament.sport === sport;
      const matchesStatus = status === "all" || tournament.status === status;
      return matchesSearch && matchesSport && matchesStatus;
    });
  }, [data.tournaments, search, sport, status]);

  const columns = useMemo<ColumnDef<Tournament, unknown>[]>(
    () => [
      {
        accessorKey: "code",
        header: "Tournament ID",
        cell: ({ row }) => <span className="font-mono text-mono-sm text-on-surface-muted">{row.original.code}</span>,
        meta: { searchValue: (row) => row.code },
      },
      {
        accessorKey: "name",
        header: "Tournament Name",
        cell: ({ row }) => (
          <div className="min-w-[200px]">
            <Link href={`/tournaments/${row.original.code}`} className="font-title text-title-sm text-accent hover:underline">
              {row.original.name}
            </Link>
            <p className="text-body-sm text-on-surface-subtle">{row.original.venue}</p>
          </div>
        ),
      },
      { accessorKey: "sport", header: "Sport" },
      {
        accessorKey: "organizer",
        header: "Organizer",
        cell: ({ row }) => (
          <div className="max-w-[200px]">
            <p className="truncate text-body-sm text-on-surface">{row.original.organizer}</p>
            <p className="truncate text-body-sm text-on-surface-subtle">{row.original.organizerContact}</p>
          </div>
        ),
      },
      {
        accessorKey: "startDate",
        header: "Dates & Location",
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-body-sm text-on-surface-muted">
            {formatDateRange(row.original.startDate, row.original.endDate)} • {row.original.city}
          </span>
        ),
      },
      {
        accessorKey: "projectValue",
        header: "Project Value",
        cell: ({ row }) => <span className="font-title text-title-sm tabular-nums text-on-surface">{formatINR(row.original.projectValue)}</span>,
        meta: { align: "right" },
      },
      {
        accessorKey: "status",
        header: "Project Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        accessorKey: "paymentStatus",
        header: "Payment Status",
        cell: ({ row }) => <StatusBadge status={row.original.paymentStatus} />,
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <Button asChild variant="link" size="sm" className="h-auto px-0">
            <Link href={`/tournaments/${row.original.code}`} aria-label={`Open ${row.original.name}`}>
              Open <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        ),
        meta: { align: "right" },
      },
    ],
    [],
  );

  const activeCount = data.tournaments.filter((item) => item.status === "In Progress" || item.status === "Confirmed").length;
  const portfolioValue = data.tournaments.reduce((total, tournament) => total + tournament.projectValue, 0);
  const upcoming = data.tournaments.filter((tournament) => daysUntil(tournament.startDate) > 0).length;

  return (
    <>
      <PageHeader
        title="Tournament Portfolio"
        description="Every production project, its commercial value, delivery stage and payment position in one place."
        actions={
          <Button asChild>
            <Link href="/tournaments/new">
              <Plus className="h-4 w-4" aria-hidden="true" /> Create Tournament
            </Link>
          </Button>
        }
      />

      <section aria-label="Portfolio summary" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card padded>
          <p className="font-label text-label-md text-on-surface-muted">Total Tournaments</p>
          <p className="mt-1 font-headline text-headline-lg tabular-nums text-on-surface">{data.tournaments.length}</p>
        </Card>
        <Card padded>
          <p className="font-label text-label-md text-on-surface-muted">Active / Confirmed</p>
          <p className="mt-1 font-headline text-headline-lg tabular-nums text-accent">{activeCount}</p>
        </Card>
        <Card padded>
          <p className="font-label text-label-md text-on-surface-muted">Portfolio Value</p>
          <p className="mt-1 font-headline text-headline-lg tabular-nums text-on-surface">{formatINR(portfolioValue)}</p>
        </Card>
        <Card padded>
          <p className="font-label text-label-md text-on-surface-muted">Upcoming Events</p>
          <p className="mt-1 font-headline text-headline-lg tabular-nums text-warning">{upcoming}</p>
        </Card>
      </section>

      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search ID, name, organizer..."
            className="w-full sm:w-64"
          />
          <FilterDropdown
            ariaLabel="Filter by sport type"
            value={sport}
            onChange={setSport}
            options={[
              { label: "All Sports", value: "all" },
              { label: "Cricket", value: "Cricket" },
              { label: "Box Cricket", value: "Box Cricket" },
              { label: "Pickleball", value: "Pickleball" },
              { label: "Other Sports", value: "Other Sports" },
            ]}
          />
          <FilterDropdown
            ariaLabel="Filter by project status"
            value={status}
            onChange={setStatus}
            options={[{ label: "All Statuses", value: "all" }, ...statuses.map((item) => ({ label: item, value: item }))]}
          />
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-body-sm text-on-surface-subtle tabular-nums sm:block">
            {filtered.length} of {data.tournaments.length}
          </span>
          <div className="inline-flex rounded border border-border bg-surface-subtle p-0.5" role="group" aria-label="View mode">
            <button
              type="button"
              onClick={() => setView("table")}
              aria-pressed={view === "table"}
              className={cn(
                "inline-flex items-center gap-1 rounded px-3 py-1.5 font-label text-label-md transition-colors",
                view === "table" ? "bg-surface text-on-surface shadow-sm" : "text-on-surface-muted hover:text-on-surface",
              )}
            >
              <Rows3 className="h-4 w-4" aria-hidden="true" /> Table
            </button>
            <button
              type="button"
              onClick={() => setView("grid")}
              aria-pressed={view === "grid"}
              className={cn(
                "inline-flex items-center gap-1 rounded px-3 py-1.5 font-label text-label-md transition-colors",
                view === "grid" ? "bg-surface text-on-surface shadow-sm" : "text-on-surface-muted hover:text-on-surface",
              )}
            >
              <Grid2X2 className="h-4 w-4" aria-hidden="true" /> Grid
            </button>
          </div>
        </div>
      </Card>

      {view === "table" ? (
        <DataTable
          columns={columns}
          data={filtered}
          initialPageSize={10}
          onRowClick={(tournament) => router.push(`/tournaments/${tournament.code}`)}
          emptyTitle="No tournaments match these filters"
          emptyDescription="Adjust the sport, status or search query, or create a new tournament."
          emptyAction={
            <Button asChild size="sm">
              <Link href="/tournaments/new">
                <Plus className="h-4 w-4" aria-hidden="true" /> Create Tournament
              </Link>
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="No tournaments match these filters"
            description="Adjust the sport, status or search query, or create a new tournament."
            icon={Trophy}
            action={
              <Button asChild size="sm">
                <Link href="/tournaments/new">
                  <Plus className="h-4 w-4" aria-hidden="true" /> Create Tournament
                </Link>
              </Button>
            }
          />
        </Card>
      ) : (
        <section aria-label="Tournament grid" className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((tournament) => {
            const progress = Math.max(0, Math.min(100, tournament.progress));
            return (
              <Link
                key={tournament.id}
                href={`/tournaments/${tournament.code}`}
                className="group space-y-3 rounded-md border border-border bg-surface p-5 shadow-sm transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-mono-sm text-on-surface-subtle">{tournament.code}</span>
                  <StatusBadge status={tournament.status} />
                </div>
                <div>
                  <h2 className="font-title text-title-md text-on-surface group-hover:text-accent">{tournament.name}</h2>
                  <p className="mt-0.5 text-body-sm text-on-surface-muted">
                    {tournament.organizer} • {formatDateRange(tournament.startDate, tournament.endDate)}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-body-sm text-on-surface-subtle">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  {tournament.matches} matches • {tournament.grounds} {tournament.grounds === 1 ? "ground" : "grounds"} • {tournament.city}
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-body-sm">
                    <span className="text-on-surface-subtle">Execution progress</span>
                    <span className="font-medium tabular-nums text-on-surface">{progress}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${progress}%` }} />
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-3">
                  <span className="text-body-sm text-on-surface-subtle">Project Value</span>
                  <span className="font-title text-title-sm tabular-nums text-on-surface">{formatINR(tournament.projectValue)}</span>
                </div>
              </Link>
            );
          })}
        </section>
      )}
    </>
  );
}
