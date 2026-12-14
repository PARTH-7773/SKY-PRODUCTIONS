"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type RowData,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { SearchInput } from "@/components/shared/search-input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

declare module "@tanstack/react-table" {
  interface ColumnMeta<TData extends RowData, TValue> {
    align?: "left" | "center" | "right";
    headerClassName?: string;
    cellClassName?: string;
    /** Extra hidden text used by the global search filter. */
    searchValue?: (row: TData) => string;
  }
}

// TanStack's heterogeneous column generics need a permissive cell value alias here.
type AnyColumn<T> = ColumnDef<T, any>;

interface DataTableProps<TData> {
  columns: AnyColumn<TData>[];
  data: TData[];
  searchable?: boolean;
  searchPlaceholder?: string;
  toolbar?: ReactNode;
  initialPageSize?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  onRowClick?: (row: TData) => void;
  getRowClassName?: (row: TData) => string | undefined;
  className?: string;
  footer?: ReactNode;
  dense?: boolean;
}

export function DataTable<TData>({
  columns,
  data,
  searchable = false,
  searchPlaceholder = "Search…",
  toolbar,
  initialPageSize = 10,
  emptyTitle = "No records found",
  emptyDescription = "Try adjusting your search or filters.",
  emptyAction,
  onRowClick,
  getRowClassName,
  className,
  footer,
  dense,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [pageIndex, setPageIndex] = useState(0);

  const filterValue = globalFilter.trim().toLowerCase();

  const filteredData = useMemo(() => {
    if (!filterValue) return data;
    return data.filter((row) =>
      columns.some((column) => {
        const searchValue = column.meta?.searchValue?.(row);
        if (searchValue) return searchValue.toLowerCase().includes(filterValue);
        const accessorKey = "accessorKey" in column ? column.accessorKey : undefined;
        if (typeof accessorKey === "string" || typeof accessorKey === "number") {
          const value = (row as Record<string, unknown>)[String(accessorKey)];
          return value != null && String(value).toLowerCase().includes(filterValue);
        }
        return false;
      }),
    );
  }, [columns, data, filterValue]);

  // TanStack needs a stable filter state; we pre-filter above to keep the table render deterministic.
  const table = useReactTable({
    data: filteredData,
    columns,
    state: { sorting, pagination: { pageIndex, pageSize } },
    onSortingChange: setSorting,
    onPaginationChange: (updater) => {
      const next = typeof updater === "function" ? updater({ pageIndex, pageSize }) : updater;
      setPageIndex(next.pageIndex);
      setPageSize(next.pageSize);
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const pageCount = Math.max(1, table.getPageCount());
  const rows = table.getRowModel().rows;

  const handleFilterChange = (value: string) => {
    setGlobalFilter(value);
    setPageIndex(0);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setPageIndex(0);
  };

  return (
    <div className={cn("overflow-hidden rounded-md border border-border bg-surface shadow-sm", className)}>
      {searchable || toolbar ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          {searchable ? (
            <SearchInput
              value={globalFilter}
              onChange={handleFilterChange}
              placeholder={searchPlaceholder}
              className="w-full sm:w-72"
            />
          ) : (
            <span />
          )}
          {toolbar ? <div className="flex flex-wrap items-center gap-2">{toolbar}</div> : null}
        </div>
      ) : null}

      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const align = header.column.columnDef.meta?.align;
                const canSort = header.column.getCanSort();
                const sortState = header.column.getIsSorted();
                return (
                  <TableHead
                    key={header.id}
                    className={cn(
                      align === "right" && "text-right",
                      align === "center" && "text-center",
                      header.column.columnDef.meta?.headerClassName,
                    )}
                    aria-sort={sortState === "asc" ? "ascending" : sortState === "desc" ? "descending" : canSort ? "none" : undefined}
                  >
                    {header.isPlaceholder ? null : canSort ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className={cn(
                          "inline-flex items-center gap-1 uppercase tracking-wider transition-colors hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                          align === "right" && "flex-row-reverse",
                        )}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {sortState === "asc" ? (
                          <ArrowUp className="h-3 w-3" aria-hidden="true" />
                        ) : sortState === "desc" ? (
                          <ArrowDown className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-40" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      flexRender(header.column.columnDef.header, header.getContext())
                    )}
                  </TableHead>
                );
              })}
            </tr>
          ))}
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-2">
                <EmptyState
                  title={emptyTitle}
                  description={emptyDescription}
                  icon={Inbox}
                  action={emptyAction}
                  className="py-10"
                />
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <TableRow
                key={row.id}
                onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                onKeyDown={
                  onRowClick
                    ? (event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          onRowClick(row.original);
                        }
                      }
                    : undefined
                }
                tabIndex={onRowClick ? 0 : undefined}
                className={cn(onRowClick && "cursor-pointer", getRowClassName?.(row.original))}
              >
                {row.getVisibleCells().map((cell) => {
                  const align = cell.column.columnDef.meta?.align;
                  return (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        dense ? "py-2.5" : "py-3.5",
                        align === "right" && "text-right tabular-nums",
                        align === "center" && "text-center",
                        cell.column.columnDef.meta?.cellClassName,
                      )}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {rows.length > 0 ? (
        <div className="border-t border-border">
          <Pagination
            pageIndex={pageIndex}
            pageCount={pageCount}
            pageSize={pageSize}
            totalRows={filteredData.length}
            onPageChange={setPageIndex}
            onPageSizeChange={handlePageSizeChange}
          />
        </div>
      ) : null}
      {footer}
    </div>
  );
}
