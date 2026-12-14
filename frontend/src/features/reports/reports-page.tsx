"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  Printer,
  ReceiptText,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { useDemoStore } from "@/providers/demo-store";
import { monthlyFinance } from "@/lib/mock-data";
import { invoiceTotals } from "@/lib/selectors";
import { formatINR, formatCompactINR, formatPercent, percentOf } from "@/lib/currency";
import { downloadCsv } from "@/lib/download";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { ChartCard } from "@/components/shared/chart-card";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  CategoryDonut,
  ChartLegend,
  ProfitByTournamentChart,
  RevenueExpenseChart,
} from "@/components/charts/finance-charts";
import { cn } from "@/lib/utils";

type ReportId =
  | "profitability"
  | "revenue"
  | "expense"
  | "estimated-vs-actual"
  | "organizer"
  | "sponsor"
  | "outstanding"
  | "equipment"
  | "monthly";

const reports: { id: ReportId; label: string; description: string }[] = [
  {
    id: "profitability",
    label: "Actual Profitability Report",
    description: "Recognized revenue, estimated and actual cost, cash collected and realized profit per tournament.",
  },
  {
    id: "revenue",
    label: "Tournament Revenue Report",
    description: "Invoiced revenue, cash collected and receivables per tournament.",
  },
  {
    id: "expense",
    label: "Tournament Expense Report",
    description: "Estimated versus actual project expenses and cost variance per tournament.",
  },
  {
    id: "estimated-vs-actual",
    label: "Estimated vs Actual Cost Report",
    description: "Baseline cost against committed spend, with variance and variance percentage.",
  },
  {
    id: "organizer",
    label: "Organizer Payment Report",
    description: "Collections from tournament organizers, including open organizer balances.",
  },
  {
    id: "sponsor",
    label: "Sponsor Payment Report",
    description: "Sponsorship invoices, cash received and outstanding sponsor balances.",
  },
  {
    id: "outstanding",
    label: "Outstanding Payment Report",
    description: "All open receivables with pending balances, ranked by exposure.",
  },
  {
    id: "equipment",
    label: "Equipment Rental Cost Report",
    description: "Rental cost from the budget sheet against each tournament's actual spend.",
  },
  {
    id: "monthly",
    label: "Monthly Financial Report",
    description: "Month-wise revenue, expenses and realized profit for the last six months.",
  },
];

type ColumnKey =
  | "revenue"
  | "cash"
  | "outstanding"
  | "estCost"
  | "actualCost"
  | "variance"
  | "profit"
  | "margin"
  | "rentalCost";

const columnsByReport: Record<ReportId, ColumnKey[]> = {
  profitability: ["revenue", "estCost", "actualCost", "cash", "profit", "margin"],
  revenue: ["revenue", "cash", "outstanding", "profit", "margin"],
  expense: ["estCost", "actualCost", "variance", "profit", "margin"],
  "estimated-vs-actual": ["estCost", "actualCost", "variance", "margin"],
  organizer: ["revenue", "cash", "outstanding"],
  sponsor: ["revenue", "cash", "outstanding"],
  outstanding: ["revenue", "cash", "outstanding"],
  equipment: ["rentalCost", "estCost", "actualCost", "variance"],
  monthly: ["revenue", "actualCost", "profit", "margin"],
};

const columnLabels: Record<ColumnKey, string> = {
  revenue: "Recognized Revenue",
  cash: "Cash Received",
  outstanding: "Pending",
  estCost: "Est. Cost",
  actualCost: "Actual Cost",
  variance: "Variance",
  profit: "Actual Profit",
  margin: "Margin",
  rentalCost: "Equipment Rental",
};

interface ReportRow {
  id: string;
  name: string;
  code?: string;
  month?: string;
  revenue: number;
  cash: number;
  outstanding: number;
  estCost: number;
  actualCost: number;
  variance: number;
  profit: number;
  margin: number;
  rentalCost: number;
}

const categoryGroups = [
  { name: "Equipment & Rental", categories: ["Equipment", "Equipment Rental"] },
  { name: "Manpower", categories: ["Manpower"] },
  { name: "Transportation", categories: ["Transportation"] },
  { name: "Food & Stay", categories: ["Accommodation", "Accommodation & Food", "Food"] },
  { name: "Technical Setup", categories: ["Technical Setup"] },
  { name: "Other / Contingency", categories: ["Other", "Contingency"] },
];

export function ReportsPage() {
  const { data } = useDemoStore();
  const [reportId, setReportId] = useState<ReportId>("profitability");
  const [fromDate, setFromDate] = useState("2026-01-01");
  const [toDate, setToDate] = useState("2026-12-31");

  const report = reports.find((item) => item.id === reportId) ?? reports[0];
  const totals = invoiceTotals(data.invoices);
  const actualExpenses = data.tournaments.reduce((total, tournament) => total + tournament.actualExpenses, 0);
  const recognizedRevenue = totals.invoiced;
  const actualProfit = recognizedRevenue - actualExpenses;

  const reportInvoices = useMemo(() => {
    if (reportId === "organizer") return data.invoices.filter((invoice) => invoice.partyType === "Organizer");
    if (reportId === "sponsor") return data.invoices.filter((invoice) => invoice.partyType === "Sponsor");
    return data.invoices;
  }, [data.invoices, reportId]);

  const dateFilteredTournaments = useMemo(
    () =>
      data.tournaments.filter((tournament) => {
        if (!fromDate || !toDate) return true;
        return tournament.startDate <= toDate && tournament.endDate >= fromDate;
      }),
    [data.tournaments, fromDate, toDate],
  );

  const rows = useMemo<ReportRow[]>(() => {
    if (reportId === "monthly") {
      return monthlyFinance.map((entry) => {
        const profit = entry.revenue - entry.expenses;
        return {
          id: entry.month,
          name: entry.month,
          month: entry.month,
          revenue: entry.revenue,
          cash: entry.revenue,
          outstanding: 0,
          estCost: entry.expenses,
          actualCost: entry.expenses,
          variance: 0,
          profit,
          margin: percentOf(profit, entry.revenue || 1),
          rentalCost: 0,
        };
      });
    }

    return dateFilteredTournaments
      .map((tournament) => {
        const tournamentInvoices = reportInvoices.filter(
          (invoice) => invoice.tournamentId === tournament.id && invoice.status !== "Cancelled",
        );
        const revenue = tournamentInvoices.reduce((total, invoice) => total + invoice.amount, 0);
        const cash = tournamentInvoices.reduce((total, invoice) => total + invoice.paid, 0);
        const rentalCost = (data.budgets[tournament.id] ?? [])
          .filter((line) => line.category === "Equipment" || line.category === "Equipment Rental")
          .reduce((total, line) => total + line.qty * line.unitCost, 0);

        return {
          id: tournament.id,
          name: tournament.name,
          code: tournament.code,
          revenue,
          cash,
          outstanding: Math.max(0, revenue - cash),
          estCost: tournament.estimatedCost,
          actualCost: tournament.actualExpenses,
          variance: tournament.actualExpenses - tournament.estimatedCost,
          profit: revenue - tournament.actualExpenses,
          margin: percentOf(revenue - tournament.actualExpenses, revenue || 1),
          rentalCost,
        };
      })
      .filter((row) => (reportId === "outstanding" ? row.outstanding > 0 : true))
      .sort((a, b) => b.revenue - a.revenue);
  }, [data.budgets, dateFilteredTournaments, reportId, reportInvoices]);

  const tableTotals = rows.reduce(
    (acc, row) => ({
      revenue: acc.revenue + row.revenue,
      cash: acc.cash + row.cash,
      outstanding: acc.outstanding + row.outstanding,
      estCost: acc.estCost + row.estCost,
      actualCost: acc.actualCost + row.actualCost,
      variance: acc.variance + row.variance,
      profit: acc.profit + row.profit,
      rentalCost: acc.rentalCost + row.rentalCost,
    }),
    { revenue: 0, cash: 0, outstanding: 0, estCost: 0, actualCost: 0, variance: 0, profit: 0, rentalCost: 0 },
  );

  const chartRows = [...rows].sort((a, b) => b.revenue - a.revenue).slice(0, 6);

  const categoryData = useMemo(() => {
    const totalsByCategory = categoryGroups.map((group) => ({
      name: group.name,
      value: Object.entries(data.budgets)
        .filter(([tournamentId]) => dateFilteredTournaments.some((tournament) => tournament.id === tournamentId))
        .flatMap(([, lines]) => lines)
        .filter((line) => group.categories.includes(line.category))
        .reduce((total, line) => total + line.qty * line.unitCost, 0),
    }));
    return totalsByCategory.filter((entry) => entry.value > 0);
  }, [data.budgets, dateFilteredTournaments]);

  const budgetExpenseTotal = categoryData.reduce((total, entry) => total + entry.value, 0);

  const renderCell = (row: ReportRow, key: ColumnKey) => {
    switch (key) {
      case "revenue":
        return <span className="tabular-nums text-on-surface">{formatINR(row.revenue)}</span>;
      case "cash":
        return <span className="tabular-nums text-success">{formatINR(row.cash)}</span>;
      case "outstanding":
        return <span className={cn("tabular-nums", row.outstanding > 0 ? "text-danger" : "text-success")}>{formatINR(row.outstanding)}</span>;
      case "estCost":
        return <span className="tabular-nums text-on-surface-muted">{formatINR(row.estCost)}</span>;
      case "actualCost":
        return <span className="tabular-nums text-on-surface">{formatINR(row.actualCost)}</span>;
      case "variance":
        return (
          <span className={cn("tabular-nums", row.variance > 0 ? "text-danger" : "text-success")}>
            {formatINR(row.variance, { signed: true })}
          </span>
        );
      case "profit":
        return (
          <span className={cn("font-title text-title-sm tabular-nums", row.profit >= 0 ? "text-success" : "text-danger")}>
            {formatINR(row.profit)}
          </span>
        );
      case "margin":
        return <span className="tabular-nums text-on-surface-muted">{formatPercent(row.margin)}</span>;
      case "rentalCost":
        return <span className="tabular-nums text-on-surface">{formatINR(row.rentalCost)}</span>;
      default:
        return null;
    }
  };

  const reportColumns = columnsByReport[reportId];

  const exportCsvReport = () => {
    downloadCsv(`sky-productions-${reportId}-report.csv`, [
      ["SKY PRODUCTIONs — " + report.label],
      [`Period: ${fromDate} to ${toDate}`],
      [],
      ["Tournament / Month", "Code", ...reportColumns.map((key) => columnLabels[key])],
      ...rows.map((row) => [
        row.name,
        row.code ?? "",
        ...reportColumns.map((key) => {
          const value = row[key];
          return typeof value === "number" ? Math.round(value) : value;
        }),
      ]),
      [],
      ["Totals", "", ...reportColumns.map((key) => Math.round(tableTotals[key as keyof typeof tableTotals] ?? 0))],
    ]);
    toast.success("Report exported", { description: `${report.label} downloaded as CSV.` });
  };

  const exportPdfReport = () => {
    toast.success("Opening print dialog", {
      description: "Choose “Save as PDF” in the browser print dialog to export this report.",
    });
    window.print();
  };

  return (
    <>
      <PageHeader
        title="Financial Reports & Profitability Analytics"
        description="Accrual-based profitability reporting across tournaments, with cost variance and collection performance."
        actions={
          <>
            <Button variant="secondary" onClick={exportCsvReport}>
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" /> Export to Excel
            </Button>
            <Button onClick={exportPdfReport}>
              <Printer className="h-4 w-4" aria-hidden="true" /> Export PDF
            </Button>
          </>
        }
      />

      <div className="print-report space-y-6">
        <section aria-label="Financial summary" className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <StatCard label="Revenue Invoiced" value={formatINR(recognizedRevenue)} icon={ReceiptText} />
          <StatCard label="Cash Received" value={formatINR(totals.collected)} tone="success" icon={Wallet} />
          <StatCard label="Outstanding Receivables" value={formatINR(totals.outstanding)} tone="warning" />
          <StatCard label="Actual Project Expenses" value={formatINR(actualExpenses)} tone="danger" />
          <StatCard
            label="Actual Profit (Recognized)"
            value={formatINR(actualProfit)}
            tone={actualProfit >= 0 ? "success" : "danger"}
            icon={TrendingUp}
            hint={`${formatPercent(percentOf(actualProfit, recognizedRevenue || 1))} net margin`}
            hintTone={actualProfit >= 0 ? "success" : "danger"}
          />
        </section>

        <Card className="flex flex-wrap items-end justify-between gap-4 p-4">
          <div className="flex flex-1 flex-wrap items-end gap-3">
            <label className="flex min-w-[240px] flex-1 flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface-muted">Report Type</span>
              <Select
                aria-label="Select report type"
                value={reportId}
                onChange={(event) => setReportId(event.target.value as ReportId)}
                className="h-9 font-medium"
              >
                {reports.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface-muted">From</span>
              <Input
                type="date"
                aria-label="Report start date"
                value={fromDate}
                onChange={(event) => setFromDate(event.target.value)}
                className="h-9 w-40"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface-muted">To</span>
              <Input
                type="date"
                aria-label="Report end date"
                value={toDate}
                onChange={(event) => setToDate(event.target.value)}
                className="h-9 w-40"
              />
            </label>
          </div>
          <div className="max-w-md text-body-sm text-on-surface-subtle">
            <p className="font-label text-label-md text-on-surface">{report.label}</p>
            <p className="mt-0.5">{report.description}</p>
            <p className="mt-1">Actual Profit = Recognized Revenue − Actual Project Expenses</p>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <h2 className="font-headline text-headline-sm text-on-surface">
                {reportId === "monthly" ? "Monthly Financial Performance" : "Tournament Profitability & Cost Variance"}
              </h2>
              <p className="mt-0.5 text-body-sm text-on-surface-subtle">
                {reportId === "monthly"
                  ? "Last six months of recognized revenue and actual expenses"
                  : `${rows.length} tournament${rows.length === 1 ? "" : "s"} in period • sorted by recognized revenue`}
              </p>
            </div>
            <StatusBadge status="Approved" label={`Period ${fromDate.slice(0, 7)} → ${toDate.slice(0, 7)}`} />
          </div>

          {rows.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <BarChart3 className="mx-auto mb-2 h-5 w-5 text-on-surface-subtle" aria-hidden="true" />
              <p className="font-title text-title-sm text-on-surface">No data for this report and period</p>
              <p className="mt-1 text-body-sm text-on-surface-subtle">Adjust the date range or choose another report.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-[220px]">
                    {reportId === "monthly" ? "Month" : "Tournament"}
                  </TableHead>
                  {reportColumns.map((key) => (
                    <TableHead key={key} className="text-right">
                      {columnLabels[key]}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      {reportId === "monthly" ? (
                        <span className="font-title text-title-sm text-on-surface">{row.month} 2026</span>
                      ) : (
                        <>
                          <Link
                            href={`/tournaments/${row.id}`}
                            className="font-title text-title-sm text-on-surface hover:text-accent hover:underline"
                          >
                            {row.name}
                          </Link>
                          <p className="font-mono text-mono-sm text-on-surface-subtle">{row.code}</p>
                        </>
                      )}
                    </TableCell>
                    {reportColumns.map((key) => (
                      <TableCell key={key} className="text-right">
                        {renderCell(row, key)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
              <tfoot className="border-t border-border bg-surface-subtle">
                <TableRow className="hover:bg-transparent">
                  <TableCell className="font-title text-title-sm text-on-surface">Total</TableCell>
                  {reportColumns.map((key) => (
                    <TableCell key={key} className="text-right font-title text-title-sm">
                      {key === "margin"
                        ? formatPercent(percentOf(tableTotals.profit, tableTotals.revenue || 1))
                        : key === "variance"
                          ? formatINR(tableTotals.variance, { signed: true })
                          : formatINR(tableTotals[key as keyof typeof tableTotals])}
                    </TableCell>
                  ))}
                </TableRow>
              </tfoot>
            </Table>
          )}
        </Card>

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
          <ChartCard
            title="Revenue vs Expenses"
            description="Monthly recognized revenue against project expenses"
            className="xl:col-span-2"
            action={
              <Button variant="secondary" size="sm" onClick={exportCsvReport}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" /> CSV
              </Button>
            }
            footer={<ChartLegend items={[{ label: "Revenue", color: "#2563EB" }, { label: "Expenses", color: "#334155" }]} />}
          >
            <RevenueExpenseChart data={monthlyFinance} height={280} />
          </ChartCard>

          <ChartCard
            title="Expense by Category"
            description="Budgeted spend across the selected period"
            footer={
              <div className="flex items-center justify-between gap-2">
                <span>Total planned spend</span>
                <span className="font-title text-title-sm tabular-nums text-on-surface">{formatINR(budgetExpenseTotal)}</span>
              </div>
            }
          >
            <CategoryDonut
              data={categoryData}
              centerLabel="planned cost"
              centerValue={formatCompactINR(budgetExpenseTotal)}
              height={230}
            />
            <ChartLegend
              className="mt-3 justify-center"
              items={categoryData.map((entry, index) => ({
                label: entry.name,
                color: ["#2563EB", "#60A5FA", "#334155", "#94A3B8", "#12883E", "#A56A07"][index % 6],
                value: formatPercent(percentOf(entry.value, budgetExpenseTotal || 1)),
              }))}
            />
          </ChartCard>
        </div>

        <ChartCard
          title="Tournament Profitability"
          description="Recognized revenue, actual expenses and realized profit for the largest tournaments in scope"
          footer={
            <div className="flex flex-wrap items-center justify-between gap-2">
              <ChartLegend
                items={[
                  { label: "Recognized revenue", color: "#2563EB" },
                  { label: "Actual expenses", color: "#334155" },
                  { label: "Actual profit", color: "#12883E" },
                ]}
              />
              <span className="tabular-nums">
                Profit in scope: {formatINR(chartRows.reduce((total, row) => total + row.profit, 0))}
              </span>
            </div>
          }
        >
          <ProfitByTournamentChart
            data={chartRows.map((row) => ({
              name: row.name.length > 28 ? `${row.name.slice(0, 27)}…` : row.name,
              revenue: row.revenue,
              expenses: row.actualCost,
              profit: row.profit,
            }))}
            height={Math.max(220, chartRows.length * 46)}
          />
        </ChartCard>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface px-4 py-3 text-body-sm text-on-surface-muted shadow-sm">
          <span>
            Generated from demo data • {data.tournaments.length} tournaments • {data.invoices.length} invoices
          </span>
          <span className="font-title text-title-sm tabular-nums text-on-surface">
            Net margin: {formatPercent(percentOf(actualProfit, recognizedRevenue || 1))}
          </span>
        </div>
      </div>
    </>
  );
}
