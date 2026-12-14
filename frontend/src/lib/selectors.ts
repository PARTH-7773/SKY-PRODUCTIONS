import type {
  BudgetLine,
  ExecutionTask,
  Invoice,
  Payment,
  Requirement,
  Tournament,
} from "@/types";
import { daysOverdue, isDueThisWeek } from "@/lib/dates";
import { sum } from "@/lib/utils";

export function invoiceOutstanding(invoice: Invoice) {
  return Math.max(0, invoice.amount - invoice.paid);
}

export function invoiceIsOverdue(invoice: Invoice) {
  return (
    invoiceOutstanding(invoice) > 0 &&
    invoice.status !== "Draft" &&
    invoice.status !== "Cancelled" &&
    daysOverdue(invoice.dueDate) > 0
  );
}

export function invoiceSettledStatus(invoice: Invoice): Invoice["status"] {
  if (invoice.status === "Draft" || invoice.status === "Cancelled") return invoice.status;
  if (invoice.paid >= invoice.amount) return "Paid";
  if (invoiceIsOverdue(invoice)) return "Overdue";
  if (invoice.paid > 0) return "Partially Paid";
  return "Issued";
}

export function invoiceTotals(invoices: Invoice[]) {
  const active = invoices.filter((invoice) => invoice.status !== "Cancelled");
  const invoiced = sum(active.map((invoice) => invoice.amount));
  const collected = sum(active.map((invoice) => invoice.paid));
  const outstanding = sum(active.map(invoiceOutstanding));
  const overdue = sum(active.filter(invoiceIsOverdue).map(invoiceOutstanding));
  const dueThisWeek = sum(
    active
      .filter((invoice) => invoiceOutstanding(invoice) > 0 && !invoiceIsOverdue(invoice) && isDueThisWeek(invoice.dueDate))
      .map(invoiceOutstanding),
  );
  return { invoiced, collected, outstanding, overdue, dueThisWeek };
}

export function openInvoices(invoices: Invoice[]) {
  return invoices.filter((invoice) => invoiceOutstanding(invoice) > 0 && invoice.status !== "Cancelled");
}

export function requirementTotal(requirement: Requirement) {
  return requirement.qty * requirement.unitCost;
}

export function requirementTotals(requirements: Requirement[]) {
  const total = sum(requirements.map(requirementTotal));
  const pending = requirements.filter((requirement) => requirement.approval === "Pending").length;
  return { total, pending };
}

export function budgetLineTotal(line: BudgetLine) {
  return line.qty * line.unitCost;
}

export function budgetTotals(lines: BudgetLine[], negotiatedPrice: number) {
  const total = sum(lines.map(budgetLineTotal));
  const byCategory = lines.reduce<Record<string, number>>((acc, line) => {
    acc[line.category] = (acc[line.category] ?? 0) + budgetLineTotal(line);
    return acc;
  }, {});
  const profit = negotiatedPrice - total;
  const margin = negotiatedPrice > 0 ? (profit / negotiatedPrice) * 100 : 0;
  return { total, byCategory, profit, margin };
}

export function executionProgress(tasks: ExecutionTask[]) {
  const total = tasks.length;
  const done = tasks.filter((task) => task.completed).length;
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 };
}

export function paymentTotals(payments: Payment[]) {
  return { total: sum(payments.map((payment) => payment.amount)), count: payments.length };
}

export function quotationSubtotal(quotation: { lineItems: { qty: number; rate: number }[] }) {
  return sum(quotation.lineItems.map((line) => line.qty * line.rate));
}

export function quotationTotal(quotation: {
  lineItems: { qty: number; rate: number }[];
  discount: number;
  taxPercent: number;
}) {
  const subtotal = quotationSubtotal(quotation);
  const taxable = Math.max(0, subtotal - quotation.discount);
  return Math.round(taxable + (taxable * quotation.taxPercent) / 100);
}

export function budgetCategorySummary(
  lines: BudgetLine[],
  mapped: { key: string; label: string; categories: BudgetLine["category"][] }[],
) {
  return mapped.map((group) => ({
    ...group,
    total: sum(
      lines
        .filter((line) => group.categories.includes(line.category))
        .map((line) => line.qty * line.unitCost),
    ),
  }));
}

export function tournamentOutstanding(tournament: Tournament, invoices: Invoice[]) {
  return sum(
    invoices
      .filter((invoice) => invoice.tournamentId === tournament.id)
      .map(invoiceOutstanding),
  );
}

export function tournamentProfit(tournament: Tournament) {
  return tournament.projectValue - tournament.actualExpenses;
}

export function isActiveTournament(tournament: Tournament) {
  return tournament.status === "In Progress" || tournament.status === "Confirmed";
}
