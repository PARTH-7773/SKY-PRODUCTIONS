import { differenceInCalendarDays, format, parseISO, isValid } from "date-fns";

/** Business date used for demo aging so server/client renders stay deterministic. */
export const DEMO_TODAY = new Date(2026, 11, 14);

export function toDate(value: string | Date | null | undefined) {
  if (!value) return null;
  const date = typeof value === "string" ? parseISO(value) : value;
  return isValid(date) ? date : null;
}

/** DD MMM YYYY — the single date format used across the app. */
export function formatDate(value: string | Date | null | undefined, fallback = "—") {
  const date = toDate(value);
  return date ? format(date, "dd MMM yyyy") : fallback;
}

export function formatDateRange(start: string | Date, end: string | Date) {
  const startDate = toDate(start);
  const endDate = toDate(end);
  if (!startDate) return "—";
  if (!endDate || startDate.getTime() === endDate.getTime()) return formatDate(startDate);
  return `${format(startDate, "dd MMM")} – ${format(endDate, "dd MMM yyyy")}`;
}

export function formatDateTime(value: string | Date | null | undefined) {
  const date = toDate(value);
  return date ? format(date, "dd MMM yyyy • hh:mm a") : "—";
}

export function daysBetween(from: string | Date, to: string | Date) {
  const start = toDate(from);
  const end = toDate(to);
  if (!start || !end) return 0;
  return differenceInCalendarDays(end, start);
}

/** Positive number of days past due. Returns 0 when not overdue. */
export function daysOverdue(dueDate: string, asOf: Date = DEMO_TODAY) {
  return Math.max(0, differenceInCalendarDays(asOf, toDate(dueDate) ?? asOf));
}

export function daysUntil(dueDate: string, asOf: Date = DEMO_TODAY) {
  return differenceInCalendarDays(toDate(dueDate) ?? asOf, asOf);
}

export function isDueThisWeek(dueDate: string, asOf: Date = DEMO_TODAY) {
  const diff = daysUntil(dueDate, asOf);
  return diff >= 0 && diff <= 7;
}

export function todayInputValue(asOf: Date = DEMO_TODAY) {
  return format(asOf, "yyyy-MM-dd");
}

export function formatMonth(value: string | Date) {
  const date = toDate(value);
  return date ? format(date, "MMM yyyy") : "—";
}
