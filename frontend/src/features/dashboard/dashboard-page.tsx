"use client";

import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CircleDollarSign,
  Clock,
  Mail,
  Plus,
  ReceiptText,
  Trophy,
  TrendingUp,
  UserPlus,
  Wallet,
} from "lucide-react";
import { useDemoStore } from "@/providers/demo-store";
import { formatINR, formatPercent, percentOf } from "@/lib/currency";
import { formatDate, formatDateRange, DEMO_TODAY } from "@/lib/dates";
import {
  invoiceIsOverdue,
  invoiceOutstanding,
  invoiceTotals,
  isActiveTournament,
  tournamentOutstanding,
} from "@/lib/selectors";
import { sum } from "@/lib/utils";
import { monthlyFinance, monthlyTournaments } from "@/lib/mock-data";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/ui/badge";
import { ChartCard } from "@/components/shared/chart-card";
import { RevenueExpenseChart, MonthlyTournamentsChart, ChartLegend } from "@/components/charts/finance-charts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { formatAxisINR } from "@/lib/currency";

const quickActions = [
  { label: "Create Tournament", href: "/tournaments/new", icon: Trophy, primary: true },
  { label: "Add Enquiry", href: "/enquiries?action=add", icon: UserPlus },
  { label: "Create Quotation", href: "/quotations?action=create", icon: ReceiptText },
  { label: "Generate Invoice", href: "/invoices?action=create", icon: Wallet },
  { label: "Record Payment", href: "/payments?action=record", icon: CircleDollarSign },
];

export function DashboardPage() {
  const { data } = useDemoStore();
  const totals = invoiceTotals(data.invoices);
  const expenses = sum(data.tournaments.map((tournament) => tournament.actualExpenses));
  const profit = totals.invoiced - expenses;
  const totalTournaments = data.tournaments.length;
  const activeTournaments = data.tournaments.filter(isActiveTournament);

  const overdueInvoices = data.invoices
    .filter((invoice) => invoiceIsOverdue(invoice) && invoiceOutstanding(invoice) > 0)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const recentTournaments = data.tournaments.slice(0, 4);
  const upcomingTournaments = data.tournaments
    .filter((tournament) => tournament.startDate > "2026-12-14")
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .slice(0, 4);

  const recentPayments = data.payments
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);

  const duePartial = Math.max(0, totals.outstanding - totals.overdue);
  const peakMonth = monthlyFinance.reduce((peak, month) => (month.revenue > peak.revenue ? month : peak), monthlyFinance[0]);
  const sportTotals = monthlyTournaments.reduce(
    (totalsBySport, month) => ({
      cricket: totalsBySport.cricket + month.cricket,
      boxCricket: totalsBySport.boxCricket + month.boxCricket,
      pickleball: totalsBySport.pickleball + month.pickleball,
    }),
    { cricket: 0, boxCricket: 0, pickleball: 0 },
  );

  return (
    <>
      <section
        aria-label="Quick Actions"
        className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface px-4 py-3 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <span className="font-label text-label-md uppercase tracking-wider text-on-surface-muted">Quick Actions</span>
          <span className="hidden text-body-sm text-on-surface-subtle sm:inline">• FY 2026–27 Operations</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.label}
                href={action.href}
                className={
                  action.primary
                    ? "inline-flex items-center gap-1.5 rounded bg-accent-surface px-3 py-1.5 font-label text-label-md text-on-accent-surface transition-colors hover:bg-accent hover:text-on-accent"
                    : "inline-flex items-center gap-1.5 rounded border border-border bg-surface px-3 py-1.5 font-label text-label-md text-on-surface transition-colors hover:bg-surface-muted"
                }
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {action.label}
              </Link>
            );
          })}
        </div>
      </section>

      <section aria-label="Key Performance Indicators" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label="Total Tournaments"
          value={totalTournaments}
          hint="FY 2026–27 season"
          icon={Trophy}
          tone="neutral"
        />
        <StatCard
          label="Active Tournaments"
          value={activeTournaments.length}
          hint={`${activeTournaments.filter((item) => item.status === "In Progress").length} live this week`}
          hintTone="accent"
          icon={CalendarDays}
          tone="accent"
        />
        <StatCard
          label="Total Revenue"
          value={formatINR(totals.invoiced)}
          hint="+18.4% vs last Qtr"
          hintTone="success"
          icon={CircleDollarSign}
          tone="neutral"
        />
        <StatCard
          label="Total Expenses"
          value={formatINR(expenses)}
          hint={`${formatPercent(percentOf(expenses, totals.invoiced || 1))} of revenue`}
          icon={ReceiptText}
          tone="neutral"
        />
        <StatCard
          label="Pending Payments"
          value={formatINR(totals.outstanding)}
          hint={`${formatINR(totals.overdue)} overdue`}
          tone="danger"
          hintTone="danger"
          icon={Clock}
          emphasis
        />
        <StatCard
          label="Actual Profit"
          value={formatINR(profit)}
          hint={`${formatPercent(percentOf(profit, totals.invoiced || 1))} net margin`}
          tone="success"
          icon={TrendingUp}
        />
      </section>

      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-3">
        <ChartCard
          title="Revenue vs Actual Expenses (INR)"
          description="Recognized project revenue compared to actual production costs"
          className="lg:col-span-2"
          action={
            <ChartLegend
              items={[
                { label: "Revenue", color: "#2563EB" },
                { label: "Expenses", color: "#334155" },
              ]}
            />
          }
          footer={
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                Peak month: {peakMonth.month} 2026 ({formatINR(peakMonth.revenue)})
              </span>
              <Link href="/reports" className="font-label text-label-md text-accent hover:underline">
                Open financial reports →
              </Link>
            </div>
          }
        >
          <RevenueExpenseChart data={monthlyFinance} height={264} />
        </ChartCard>

        <Card className="flex flex-col">
          <div className="px-5 pt-5">
            <h2 className="font-headline text-headline-sm text-on-surface">Payment Collection Status</h2>
            <p className="mt-0.5 text-body-sm text-on-surface-subtle">Total invoiced: {formatINR(totals.invoiced)}</p>
          </div>
          <div className="space-y-4 px-5 py-4">
            <CollectionRow
              label="Collected"
              percent={percentOf(totals.collected, totals.invoiced || 1)}
              amount={totals.collected}
              barClassName="bg-success"
              amountClassName="text-success"
            />
            <CollectionRow
              label="Due / Partial"
              percent={percentOf(duePartial, totals.invoiced || 1)}
              amount={duePartial}
              barClassName="bg-warning"
              amountClassName="text-warning"
            />
            <CollectionRow
              label="Overdue"
              percent={percentOf(totals.overdue, totals.invoiced || 1)}
              amount={totals.overdue}
              barClassName="bg-danger"
              amountClassName="text-danger"
            />
          </div>
          <div className="mt-auto border-t border-border px-5 pb-5 pt-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="font-label text-label-md text-on-surface-muted">Monthly Tournaments by Sport</p>
              <span className="font-label text-label-md text-on-surface-subtle">24 total</span>
            </div>
            <MonthlyTournamentsChart data={monthlyTournaments} height={150} />
            <ChartLegend
              className="mt-2 justify-between"
              items={[
                { label: "Cricket", color: "#2563EB", value: String(sportTotals.cricket) },
                { label: "Box", color: "#60A5FA", value: String(sportTotals.boxCricket) },
                { label: "Pickleball", color: "#94A3B8", value: String(sportTotals.pickleball) },
              ]}
            />
          </div>
        </Card>
      </section>

      <section className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <Card className="overflow-hidden xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Recent &amp; Active Tournaments</CardTitle>
              <p className="mt-0.5 text-body-sm text-on-surface-subtle">
                Live financial and execution status across current events
              </p>
            </div>
            <Link href="/tournaments" className="font-label text-label-md text-accent hover:underline">
              View All →
            </Link>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Tournament</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead className="text-right">Project Value</TableHead>
                <TableHead className="text-right">Outstanding</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentTournaments.map((tournament) => {
                const outstanding = tournamentOutstanding(tournament, data.invoices);
                return (
                  <TableRow key={tournament.id}>
                    <TableCell>
                      <Link
                        href={`/tournaments/${tournament.code}`}
                        className="block font-title text-title-sm text-on-surface hover:text-accent"
                      >
                        {tournament.name}
                      </Link>
                      <span className="font-mono text-mono-sm text-on-surface-subtle">
                        {tournament.code} • {tournament.sport}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-body-sm text-on-surface-muted">
                      {formatDateRange(tournament.startDate, tournament.endDate)}
                    </TableCell>
                    <TableCell className="text-right text-body-md tabular-nums text-on-surface">
                      {formatINR(tournament.projectValue)}
                    </TableCell>
                    <TableCell
                      className={`text-right font-title text-title-sm tabular-nums ${
                        outstanding === 0 ? "text-success" : outstanding > 200000 ? "text-danger" : "text-warning"
                      }`}
                    >
                      {formatINR(outstanding)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={tournament.status} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>

        <div className="space-y-6">
          <Card padded>
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="font-headline text-headline-sm text-on-surface">Overdue Invoice Alerts</h2>
              <Link href="/pending-payments" className="font-label text-label-md text-accent hover:underline">
                View All ({overdueInvoices.length})
              </Link>
            </div>
            <div className="space-y-3">
              {overdueInvoices.slice(0, 2).map((invoice) => (
                <Link
                  key={invoice.id}
                  href="/pending-payments"
                  className={`flex items-start justify-between gap-3 rounded border border-border p-3 transition-colors ${
                    invoice.partyType === "Sponsor" ? "bg-warning-surface hover:bg-warning-surface/80" : "bg-danger-surface hover:bg-danger-surface/80"
                  }`}
                >
                  <div className="min-w-0">
                    <p className={`truncate font-title text-title-sm ${invoice.partyType === "Sponsor" ? "text-on-warning-surface" : "text-on-danger-surface"}`}>
                      {invoice.billedParty} {invoice.partyType === "Sponsor" ? "(Sponsor)" : ""}
                    </p>
                    <p className={`text-body-sm ${invoice.partyType === "Sponsor" ? "text-on-warning-surface" : "text-on-danger-surface"}`}>
                      {invoice.number} • {invoice.partyType}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={`font-title text-title-sm tabular-nums ${invoice.partyType === "Sponsor" ? "text-on-warning-surface" : "text-on-danger-surface"}`}>
                      {formatINR(invoiceOutstanding(invoice))}
                    </p>
                    <span className={`font-label text-label-md ${invoice.partyType === "Sponsor" ? "text-on-warning-surface" : "text-on-danger-surface"}`}>
                      {formatDate(invoice.dueDate)} due
                    </span>
                  </div>
                </Link>
              ))}
              {overdueInvoices.length === 0 ? (
                <p className="rounded border border-border bg-success-surface px-3 py-3 text-body-sm text-on-success-surface">
                  All invoices are within their payment terms.
                </p>
              ) : null}
            </div>
          </Card>

          <Card padded>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-headline text-headline-sm text-on-surface">Upcoming Tournaments</h2>
              <Link href="/tournaments" className="font-label text-label-md text-accent hover:underline">
                Calendar →
              </Link>
            </div>
            <ul className="divide-y divide-border">
              {upcomingTournaments.map((tournament) => (
                <li key={tournament.id} className="py-2.5 first:pt-0 last:pb-0">
                  <Link href={`/tournaments/${tournament.code}`} className="flex items-start justify-between gap-3 group">
                    <div className="min-w-0">
                      <p className="truncate font-title text-title-sm text-on-surface group-hover:text-accent">{tournament.name}</p>
                      <p className="text-body-sm text-on-surface-subtle">
                        {formatDate(tournament.startDate)} • {tournament.city}
                      </p>
                    </div>
                    <StatusBadge status={tournament.status} />
                  </Link>
                </li>
              ))}
              {upcomingTournaments.length === 0 ? (
                <li className="py-3 text-body-sm text-on-surface-subtle">No upcoming tournaments scheduled.</li>
              ) : null}
            </ul>
          </Card>

          <Card padded>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-headline text-headline-sm text-on-surface">Recent Payment Activity</h2>
              <Link href="/payments" className="font-label text-label-md text-accent hover:underline">
                Ledger →
              </Link>
            </div>
            <ul className="divide-y divide-border">
              {recentPayments.map((payment) => (
                <li key={payment.id} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate font-title text-title-sm text-on-surface">{payment.payer}</p>
                    <p className="text-body-sm text-on-surface-subtle">
                      {formatDate(payment.date)} • {payment.method}
                    </p>
                  </div>
                  <span className="shrink-0 font-title text-title-sm tabular-nums text-success">
                    +{formatINR(payment.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 rounded-md border border-border bg-surface p-5 shadow-sm md:grid-cols-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-surface text-accent">
            <Mail className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-title text-title-sm text-on-surface">{data.enquiries.filter((item) => item.status !== "Converted").length} open enquiries</p>
            <p className="text-body-sm text-on-surface-subtle">Requires qualification and follow-up</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-warning-surface text-warning">
            <Plus className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-title text-title-sm text-on-surface">
              {data.requirements.filter((item) => item.approval === "Pending").length} requirements pending approval
            </p>
            <p className="text-body-sm text-on-surface-subtle">Approve estimates before dispatch planning</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-success-surface text-success">
            <TrendingUp className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-title text-title-sm text-on-surface">
              {formatAxisINR(profit)} recognized profit
            </p>
            <p className="text-body-sm text-on-surface-subtle">Recognized revenue minus actual project expenses</p>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface px-4 py-3 text-body-sm text-on-surface-subtle shadow-sm">
        <span>Demo workspace • Financial figures are mock data and are not posted to a backend.</span>
        <Button asChild variant="link" size="sm" className="h-auto p-0">
          <Link href="/reports">
            Open reports & analytics <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </>
  );
}

function CollectionRow({
  label,
  percent,
  amount,
  barClassName,
  amountClassName,
}: {
  label: string;
  percent: number;
  amount: number;
  barClassName: string;
  amountClassName: string;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2 text-body-sm">
        <span className="font-label text-label-md text-on-surface">
          {label} ({formatPercent(percent)})
        </span>
        <span className={`font-title text-title-sm tabular-nums ${amountClassName}`}>{formatINR(amount)}</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
        <div className={`h-full rounded-full ${barClassName}`} style={{ width: `${Math.min(100, percent)}%` }} />
      </div>
    </div>
  );
}
