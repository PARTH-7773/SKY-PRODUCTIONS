import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

interface ChartCardProps {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  bodyClassName?: string;
}

export function ChartCard({ title, description, action, children, footer, className, bodyClassName }: ChartCardProps) {
  return (
    <Card className={cn("flex flex-col", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
        <div>
          <h2 className="font-headline text-headline-sm text-on-surface">{title}</h2>
          {description ? <p className="mt-0.5 text-body-sm text-on-surface-subtle">{description}</p> : null}
        </div>
        {action}
      </div>
      <div className={cn("min-w-0 flex-1 px-3 py-4 sm:px-5", bodyClassName)}>{children}</div>
      {footer ? <div className="border-t border-border px-5 py-3 text-body-sm text-on-surface-muted">{footer}</div> : null}
    </Card>
  );
}
