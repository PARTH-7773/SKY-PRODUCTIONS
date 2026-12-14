import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  eyebrow?: string;
  className?: string;
}

export function PageHeader({ title, description, actions, eyebrow, className }: PageHeaderProps) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        {eyebrow ? (
          <p className="font-label text-label-md uppercase tracking-wider text-on-surface-subtle">{eyebrow}</p>
        ) : null}
        <h1 className="font-headline text-headline-lg text-on-surface">{title}</h1>
        {description ? <p className="mt-1 max-w-3xl text-body-md text-on-surface-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
