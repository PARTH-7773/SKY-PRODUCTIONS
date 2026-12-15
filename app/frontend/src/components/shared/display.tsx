import { cn } from "@/lib/utils";
import { formatINR } from "@/lib/currency";
import { formatDate } from "@/lib/dates";

export function CurrencyDisplay({
  amount,
  className,
  signed,
  compact,
}: {
  amount: number;
  className?: string;
  signed?: boolean;
  compact?: boolean;
}) {
  return (
    <span className={cn("tabular-nums", className)}>{formatINR(amount, { signed, compact })}</span>
  );
}

export function DateDisplay({
  value,
  className,
  fallback = "—",
}: {
  value: string | Date | null | undefined;
  className?: string;
  fallback?: string;
}) {
  return (
    <time dateTime={typeof value === "string" ? value : undefined} className={cn("tabular-nums", className)}>
      {formatDate(value, fallback)}
    </time>
  );
}
