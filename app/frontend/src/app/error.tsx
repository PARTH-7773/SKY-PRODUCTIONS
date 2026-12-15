"use client";

import { AlertTriangle, RefreshCw, LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center px-5 py-12">
      <div className="w-full max-w-lg rounded-md border border-danger/30 bg-surface p-8 text-center shadow-sm">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-surface text-danger">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-headline text-headline-lg text-on-surface">Something went wrong</h1>
        <p className="mx-auto mt-2 max-w-sm text-body-md text-on-surface-muted">
          This screen could not render. Retry the view, or return to the dashboard and try again.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Button onClick={reset}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again
          </Button>
          <Button asChild variant="secondary">
            <Link href="/dashboard">
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> Back to dashboard
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
