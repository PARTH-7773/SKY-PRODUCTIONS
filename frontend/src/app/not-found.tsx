import Link from "next/link";
import { ArrowLeft, Radio, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-5 py-12">
      <div className="w-full max-w-lg rounded-md border border-border bg-surface p-8 text-center shadow-sm">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded bg-primary text-white">
          <Radio className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="mt-5 font-label text-label-md uppercase tracking-[0.16em] text-on-surface-subtle">
          SKY PRODUCTIONs
        </p>
        <h1 className="mt-2 font-headline text-headline-lg text-on-surface">Page not found</h1>
        <p className="mx-auto mt-2 max-w-sm text-body-md text-on-surface-muted">
          The screen you requested is not part of the workspace. It may have been moved, or the tournament reference is
          invalid.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Button asChild>
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to dashboard
            </Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/tournaments">
              <SearchX className="h-4 w-4" aria-hidden="true" /> Browse tournaments
            </Link>
          </Button>
        </div>
        <p className="mt-6 border-t border-border pt-4 text-body-sm text-on-surface-subtle">
          Check the sidebar for all 15 operational screens, or use the topbar search to jump to a tournament.
        </p>
      </div>
    </main>
  );
}
