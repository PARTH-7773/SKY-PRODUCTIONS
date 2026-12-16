import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type Tone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";

const toneValue: Record<Tone, string> = {
  neutral: "text-on-surface",
  accent: "text-accent",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  info: "text-on-info-surface",
};

const toneIcon: Record<Tone, string> = {
  neutral: "text-on-surface-muted",
  accent: "text-accent",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  info: "text-on-info-surface",
};

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  tone?: Tone;
  hintTone?: Tone;
  className?: string;
  emphasis?: boolean;
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "neutral",
  hintTone,
  className,
  emphasis,
}: StatCardProps) {
  return (
    <article
      className={cn(
        "flex h-full flex-col justify-between gap-2 rounded-md border border-border bg-surface p-4 shadow-sm",
        emphasis && "border-danger/40",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-label text-label-md text-on-surface-muted">{label}</span>
        {Icon ? <Icon className={cn("h-[18px] w-[18px] shrink-0", toneIcon[tone])} aria-hidden="true" /> : null}
      </div>
      <div>
        <p className={cn("font-headline text-headline-lg tabular-nums", toneValue[tone])}>{value}</p>
        {hint ? <p className={cn("mt-0.5 text-body-sm tabular-nums", toneValue[hintTone ?? "neutral"])}>{hint}</p> : null}
      </div>
    </article>
  );
}
