"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface PaginationProps {
  pageIndex: number;
  pageCount: number;
  pageSize: number;
  totalRows: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  className?: string;
}

function pageWindow(pageIndex: number, pageCount: number) {
  const size = 5;
  let start = Math.max(0, pageIndex - Math.floor(size / 2));
  const end = Math.min(pageCount, start + size);
  start = Math.max(0, end - size);
  return Array.from({ length: end - start }, (_, index) => start + index);
}

export function Pagination({
  pageIndex,
  pageCount,
  pageSize,
  totalRows,
  onPageChange,
  onPageSizeChange,
  className,
}: PaginationProps) {
  const from = totalRows === 0 ? 0 : pageIndex * pageSize + 1;
  const to = Math.min(totalRows, (pageIndex + 1) * pageSize);
  const pages = pageWindow(pageIndex, pageCount);

  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3 px-4 py-3", className)}>
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-body-sm text-on-surface-subtle tabular-nums">
          Showing <span className="font-medium text-on-surface">{from}</span>–
          <span className="font-medium text-on-surface">{to}</span> of{" "}
          <span className="font-medium text-on-surface">{totalRows}</span>
        </p>
        {onPageSizeChange ? (
          <label className="flex items-center gap-1.5 text-body-sm text-on-surface-subtle">
            <span className="sr-only">Rows per page</span>
            <select
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
              aria-label="Rows per page"
              className="h-8 cursor-pointer rounded border border-border bg-surface px-2 text-body-sm text-on-surface focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            >
              {[5, 10, 25, 50].map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      <div className="flex items-center gap-1">
        <Button
          variant="secondary"
          size="icon-sm"
          onClick={() => onPageChange(pageIndex - 1)}
          disabled={pageIndex <= 0}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </Button>
        {pages.map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            aria-current={page === pageIndex ? "page" : undefined}
            className={cn(
              "h-7 min-w-7 rounded px-2 text-label-md tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
              page === pageIndex
                ? "bg-accent text-on-accent"
                : "border border-border bg-surface text-on-surface-muted hover:bg-surface-muted hover:text-on-surface",
            )}
          >
            {page + 1}
          </button>
        ))}
        <Button
          variant="secondary"
          size="icon-sm"
          onClick={() => onPageChange(pageIndex + 1)}
          disabled={pageIndex >= pageCount - 1}
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
