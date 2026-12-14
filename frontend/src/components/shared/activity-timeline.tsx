import { Check, Clock, Radio } from "lucide-react";
import type { TimelineEvent } from "@/types";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

const stateStyles = {
  complete: "bg-success-surface text-on-success-surface",
  active: "bg-accent-surface text-on-accent-surface",
  pending: "bg-surface-muted text-on-surface-muted",
};

const icons = { complete: Check, active: Radio, pending: Clock };

export function ActivityTimeline({ events, className }: { events: TimelineEvent[]; className?: string }) {
  if (events.length === 0) {
    return <p className="py-6 text-center text-body-sm text-on-surface-subtle">No activity recorded yet.</p>;
  }

  return (
    <ol className={cn("space-y-4", className)}>
      {events.map((event, index) => {
        const Icon = icons[event.state];
        return (
          <li key={event.id} className="flex items-start gap-3">
            <span className={cn("mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full", stateStyles[event.state])}>
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className={cn("font-title text-title-sm", event.state === "pending" ? "text-on-surface-muted" : "text-on-surface")}>
                {event.title}
              </p>
              <p className="text-body-sm text-on-surface-subtle">
                {formatDate(event.date)} • {event.description}
              </p>
              {index === 0 && event.state === "active" ? (
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-accent-surface px-2 py-0.5 font-label text-label-sm text-on-accent-surface">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" aria-hidden="true" />
                  In progress
                </span>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
