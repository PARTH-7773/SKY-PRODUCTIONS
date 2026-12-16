"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { CheckCircle2, ClipboardCheck, Plus, Wrench } from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/providers/demo-store";
import { extraServiceSchema, formResolver, type ExtraServiceFormValues } from "@/lib/validation";
import { executionProgress } from "@/lib/selectors";
import { formatINR } from "@/lib/currency";
import { formatDateRange } from "@/lib/dates";
import { PageHeader } from "@/components/shared/page-header";
import { FormField } from "@/components/shared/form-field";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Drawer } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";

const defaults: ExtraServiceFormValues = {
  description: "",
  amount: 0,
  requestedBy: "",
};

export function ExecutionPage() {
  const searchParams = useSearchParams();
  const { data, toggleExecutionTask, addExtraService, setExtraServiceStatus } = useDemoStore();
  const [selectedId, setSelectedId] = useState(
    searchParams.get("tournament") ??
      data.tournaments.find((item) => item.status === "In Progress")?.id ??
      data.tournaments[0]?.id ??
      "",
  );
  const [extraOpen, setExtraOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ExtraServiceFormValues>({
    resolver: formResolver(extraServiceSchema),
    defaultValues: defaults,
  });

  useEffect(() => {
    const tournament = searchParams.get("tournament");
    if (tournament) setSelectedId(tournament);
  }, [searchParams]);

  const tournament = data.tournaments.find((item) => item.id === selectedId) ?? data.tournaments[0];
  const tasks = useMemo(
    () => data.executions.filter((task) => task.tournamentId === tournament?.id),
    [data.executions, tournament?.id],
  );
  const extras = useMemo(
    () => data.extras.filter((extra) => extra.tournamentId === tournament?.id),
    [data.extras, tournament?.id],
  );
  const progress = executionProgress(tasks);

  const toggleTask = (taskId: string, completed: boolean, label: string) => {
    toggleExecutionTask(taskId);
    toast.success(completed ? "Milestone reopened" : "Milestone completed", { description: label });
  };

  const markDayComplete = () => {
    const next = tasks.find((task) => !task.completed);
    if (!next) {
      toast.success("All milestones complete", { description: `${tournament?.code} is ready for final settlement.` });
      return;
    }
    toggleExecutionTask(next.id);
    toast.success("Day marked complete", { description: next.label });
  };

  const submitExtra = (values: ExtraServiceFormValues) => {
    if (!tournament) return;
    addExtraService({ ...values, tournamentId: tournament.id });
    toast.success("Additional service logged", {
      description: `${values.description} — ${formatINR(values.amount)}`,
    });
    reset(defaults);
    setExtraOpen(false);
  };

  if (!tournament) {
    return (
      <Card>
        <EmptyState
          title="No tournament selected"
          description="Create a tournament to open its execution checklist."
          icon={Wrench}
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
        title="Project Execution & On-Site Checklist"
        description="Track dispatch, setup and event-day milestones, and capture add-on services requested on site."
        actions={
          <>
            <Button variant="secondary" onClick={() => setExtraOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Log Extra Service
            </Button>
            <Button onClick={markDayComplete}>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Mark Day Complete
            </Button>
          </>
        }
      />

      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded bg-surface-muted px-2 py-0.5 font-mono text-mono-sm text-on-surface-muted">{tournament.code}</span>
            <StatusBadge status={tournament.status} />
            <Select
              aria-label="Select tournament"
              value={tournament.id}
              onChange={(event) => setSelectedId(event.target.value)}
              className="h-9 w-full font-medium sm:w-auto"
            >
              {data.tournaments.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.code})
                </option>
              ))}
            </Select>
          </div>
          <div className="text-right">
            <p className="font-title text-title-md tabular-nums text-accent">
              {progress.done} / {progress.total} Milestones Complete ({progress.percent}%)
            </p>
            <p className="text-body-sm text-on-surface-subtle">
              {formatDateRange(tournament.startDate, tournament.endDate)} • {tournament.venue}, {tournament.city}
            </p>
          </div>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
          <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${progress.percent}%` }} />
        </div>
      </Card>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Execution Checklist</CardTitle>
              <p className="mt-0.5 text-body-sm text-on-surface-subtle">Pre-event, operations and closure milestones</p>
            </div>
            <span className="font-label text-label-md tabular-nums text-on-surface-muted">{tasks.length} milestones</span>
          </CardHeader>
          {tasks.length === 0 ? (
            <EmptyState
              title="No execution checklist"
              description="The milestone plan will appear once production is scheduled."
              icon={ClipboardCheck}
            />
          ) : (
            <ul className="divide-y divide-border">
              {tasks.map((task, index) => (
                <li key={task.id}>
                  <label className="flex cursor-pointer items-center justify-between gap-3 px-5 py-3.5">
                    <span className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => toggleTask(task.id, task.completed, task.label)}
                        className="mt-0.5 h-4 w-4 accent-accent"
                      />
                      <span>
                        <span className={`block text-body-md ${task.completed ? "text-on-surface-muted line-through" : "text-on-surface"}`}>
                          {index + 1}. {task.label}
                        </span>
                        <span className="text-body-sm text-on-surface-subtle">{task.phase}</span>
                      </span>
                    </span>
                    <StatusBadge status={task.completed ? "Completed" : index === progress.done ? "Active" : "Pending"} />
                  </label>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
              <h2 className="font-headline text-headline-sm text-on-surface">Additional Services</h2>
              <Button variant="link" size="sm" className="h-auto px-0" onClick={() => setExtraOpen(true)}>
                + Add Extra
              </Button>
            </div>
            <p className="mt-3 text-body-sm text-on-surface-subtle">
              Extra on-site requests are logged separately from the original quotation for add-on billing.
            </p>
            <div className="mt-3 space-y-2.5">
              {extras.length === 0 ? (
                <p className="rounded border border-dashed border-border px-3 py-4 text-center text-body-sm text-on-surface-subtle">
                  No additional services requested for this event.
                </p>
              ) : (
                extras.map((extra) => (
                  <div key={extra.id} className="space-y-2 rounded border border-border bg-surface-subtle p-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-title text-title-sm text-on-surface">{extra.description}</p>
                      <p className="shrink-0 font-title text-title-sm tabular-nums text-on-surface">{formatINR(extra.amount)}</p>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-body-sm text-on-surface-muted">Requested by {extra.requestedBy}</p>
                      <StatusBadge status={extra.status} />
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full"
                      onClick={() => {
                        const next = extra.status === "Ready to invoice" ? "Invoiced" : "Ready to invoice";
                        setExtraServiceStatus(extra.id, next);
                        toast.success("Add-on status updated", { description: `${extra.description} → ${next}` });
                      }}
                    >
                      {extra.status === "Ready to invoice" ? "Mark as invoiced" : "Reopen for invoicing"}
                    </Button>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="font-headline text-headline-sm text-on-surface">On-Site Notes</h2>
            <p className="mt-2 rounded border border-border bg-surface-subtle p-3 text-body-sm text-on-surface-muted">
              {tournament.specialInstructions || "No special instructions recorded for this tournament."}
            </p>
            <dl className="mt-3 space-y-2 text-body-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-muted">Venue</dt>
                <dd className="text-right text-on-surface">{tournament.venue}, {tournament.city}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-muted">Schedule</dt>
                <dd className="text-right text-on-surface">{tournament.schedule}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-muted">Add-ons logged</dt>
                <dd className="tabular-nums text-on-surface">{formatINR(extras.reduce((total, extra) => total + extra.amount, 0))}</dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>

      <Drawer
        open={extraOpen}
        onOpenChange={setExtraOpen}
        title="Log Additional Service"
        description={`${tournament.code} • ${tournament.name}`}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setExtraOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit(submitExtra)}>Log & Add to Invoice Queue</Button>
          </>
        }
      >
        <form className="space-y-4" onSubmit={handleSubmit(submitExtra)} noValidate>
          <FormField label="Service Description" htmlFor="extra-desc" error={errors.description?.message} required>
            <Input id="extra-desc" placeholder="e.g. Extra Drone Camera (Finals Day)" invalid={!!errors.description} {...register("description")} />
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Amount (₹)" htmlFor="extra-amount" error={errors.amount?.message} required>
              <Input id="extra-amount" type="number" min={1} step={500} invalid={!!errors.amount} {...register("amount")} />
            </FormField>
            <FormField label="Requested By" htmlFor="extra-by" error={errors.requestedBy?.message} required>
              <Input id="extra-by" placeholder="Organizer contact" invalid={!!errors.requestedBy} {...register("requestedBy")} />
            </FormField>
          </div>
          <p className="rounded border border-border bg-surface-subtle px-3 py-2 text-body-sm text-on-surface-muted">
            Add-ons are marked <strong className="font-medium text-on-surface">Ready to invoice</strong> and can be billed with the next invoice.
          </p>
        </form>
      </Drawer>
    </>
  );
}
