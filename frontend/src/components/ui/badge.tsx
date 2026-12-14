import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 font-label text-label-md leading-5",
  {
    variants: {
      variant: {
        neutral: "bg-surface-muted text-on-surface-muted",
        accent: "bg-accent-surface text-on-accent-surface",
        info: "bg-info-surface text-on-info-surface",
        success: "bg-success-surface text-on-success-surface",
        warning: "bg-warning-surface text-on-warning-surface",
        danger: "bg-danger-surface text-on-danger-surface",
        outline: "border border-border bg-surface text-on-surface-muted",
      },
      shape: {
        pill: "rounded-full",
        square: "rounded",
      },
    },
    defaultVariants: { variant: "neutral", shape: "pill" },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {
  dot?: boolean;
}

export function Badge({ className, variant, shape, dot, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, shape }), className)} {...props}>
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

type StatusTone = "neutral" | "accent" | "info" | "success" | "warning" | "danger";

const statusToneMap: Record<string, StatusTone> = {
  "in progress": "accent",
  active: "accent",
  live: "accent",
  "on site": "accent",
  "on-site": "accent",
  confirmed: "info",
  issued: "info",
  sent: "info",
  new: "info",
  contacted: "info",
  "quotation sent": "info",
  "requirements discussion": "info",
  completed: "success",
  paid: "success",
  approved: "success",
  accepted: "success",
  available: "success",
  good: "success",
  converted: "success",
  posted: "success",
  quotation: "warning",
  negotiation: "warning",
  "partially paid": "warning",
  "budget preparation": "warning",
  "due soon": "warning",
  rented: "warning",
  maintenance: "warning",
  "in maintenance": "warning",
  pending: "warning",
  "owner approval pending": "warning",
  overdue: "danger",
  cancelled: "danger",
  lost: "danger",
  rejected: "danger",
  damaged: "danger",
  "ready to invoice": "accent",
  invoiced: "accent",
  planning: "neutral",
  draft: "neutral",
  unbilled: "neutral",
  unassigned: "neutral",
  assigned: "neutral",
  leave: "neutral",
  fair: "neutral",
  external: "neutral",
  owned: "accent",
};

export interface StatusBadgeProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children"> {
  status: string;
  dot?: boolean;
  label?: string;
  shape?: "pill" | "square";
}

export function StatusBadge({ status, dot, label, shape = "pill", className, ...props }: StatusBadgeProps) {
  const normalized = status.trim().toLowerCase();
  const tone =
    statusToneMap[normalized] ??
    (normalized.includes("overdue")
      ? "danger"
      : normalized.includes("paid")
        ? "warning"
        : normalized.includes("maintenance")
          ? "danger"
          : "neutral");

  return (
    <Badge variant={tone} shape={shape} dot={dot} className={className} {...props}>
      {label ?? status}
    </Badge>
  );
}

export { badgeVariants };
