import type { LucideIcon } from "lucide-react";
import { AlertCircle, ArrowRight, Inbox } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function EmptyState({
  title,
  description,
  action,
  icon: Icon = Inbox,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: LucideIcon;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-surface-muted text-on-surface-subtle">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="font-title text-title-sm text-on-surface">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-body-sm text-on-surface-subtle">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description = "This section could not be loaded. Try again or return to the dashboard.",
  retryHref = "/dashboard",
  className,
}: {
  title?: string;
  description?: string;
  retryHref?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-danger-surface text-danger">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="font-title text-title-sm text-on-surface">{title}</p>
      <p className="mt-1 max-w-sm text-body-sm text-on-surface-subtle">{description}</p>
      <Button asChild variant="secondary" size="sm" className="mt-4">
        <Link href={retryHref}>
          Return to dashboard <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </Button>
    </div>
  );
}
