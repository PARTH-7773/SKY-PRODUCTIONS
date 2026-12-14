const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrCompactFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

export function formatINR(amount: number, options?: { signed?: boolean; compact?: boolean }) {
  const value = Number.isFinite(amount) ? amount : 0;
  if (options?.compact) {
    return inrCompactFormatter.format(value);
  }
  const formatted = inrFormatter.format(Math.abs(value));
  if (options?.signed) {
    return value < 0 ? `-${formatted}` : `+${formatted}`;
  }
  return value < 0 ? `-${formatted}` : formatted;
}

export function formatCompactINR(amount: number) {
  return inrCompactFormatter.format(Number.isFinite(amount) ? amount : 0);
}

export function formatNumber(value: number, options?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat("en-IN", options).format(Number.isFinite(value) ? value : 0);
}

export function formatPercent(value: number, digits = 1) {
  return `${(Number.isFinite(value) ? value : 0).toFixed(digits)}%`;
}

export function percentOf(value: number, total: number) {
  if (!total) return 0;
  return (value / total) * 100;
}

/** Parses "₹1,25,000" / "125000" / "1,25,000" into a number. */
export function parseCurrencyInput(value: string | number) {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const cleaned = value.replace(/[₹,\s]/g, "");
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatAxisINR(value: number) {
  if (Math.abs(value) >= 10000000) return `₹${(value / 10000000).toFixed(1)}Cr`;
  if (Math.abs(value) >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (Math.abs(value) >= 1000) return `₹${(value / 1000).toFixed(0)}K`;
  return `₹${value}`;
}
