"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, RadioTower, X } from "lucide-react";
import { navigation } from "@/constants/navigation";
import { useDemoStore } from "@/providers/demo-store";
import { invoiceIsOverdue, invoiceOutstanding } from "@/lib/selectors";
import { cn } from "@/lib/utils";

interface AppSidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function AppSidebar({ collapsed, mobileOpen, onCloseMobile }: AppSidebarProps) {
  const pathname = usePathname();
  const { data } = useDemoStore();
  const overdueCount = data.invoices.filter(
    (invoice) => invoiceIsOverdue(invoice) && invoiceOutstanding(invoice) > 0,
  ).length;

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-30 bg-primary/50 transition-opacity duration-surface-enter lg:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside
        id="app-sidebar"
        aria-label="Main navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-sidebar-border bg-sidebar text-on-sidebar transition-[width,transform] duration-surface-enter",
          collapsed ? "lg:w-[76px]" : "lg:w-64",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
      >
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-sidebar-border",
            collapsed ? "justify-center px-3" : "justify-between px-5",
          )}
        >
          <Link
            href="/dashboard"
            className="flex min-w-0 items-center gap-2.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            aria-label="SKY PRODUCTIONs dashboard"
          >
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded bg-accent text-on-accent">
              <RadioTower className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className={cn("flex min-w-0 flex-col", collapsed && "lg:hidden")}>
              <span className="truncate font-headline text-title-md leading-tight text-on-sidebar">SKY PRODUCTIONs</span>
              <span className="truncate font-label text-label-sm leading-none text-sidebar-muted">Broadcast ERP</span>
            </div>
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded p-1 text-sidebar-muted hover:text-on-sidebar lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto overflow-x-hidden p-3" aria-label="Primary">
          {navigation.map((group, groupIndex) => (
            <div key={group.label}>
              <p
                className={cn(
                  "mb-1.5 whitespace-nowrap px-3 font-label text-label-sm uppercase tracking-wider text-sidebar-muted",
                  collapsed && "lg:hidden",
                )}
              >
                {group.label}
              </p>
              {collapsed ? (
                <div
                  className={cn("mx-2 mb-2 hidden border-t border-sidebar-border lg:block", groupIndex === 0 && "lg:hidden")}
                  aria-hidden="true"
                />
              ) : null}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isActive(item.href);
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onCloseMobile}
                        title={collapsed ? item.label : undefined}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-3 rounded px-3 py-2 font-label text-label-lg transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                          active
                            ? "bg-accent text-on-accent"
                            : "text-sidebar-muted hover:bg-sidebar-hover hover:text-on-sidebar",
                          collapsed && "lg:justify-center lg:px-2",
                        )}
                      >
                        <Icon className="h-[19px] w-[19px] shrink-0" aria-hidden="true" />
                        <span className={cn("min-w-0 flex-1 truncate", collapsed && "lg:hidden")}>{item.label}</span>
                        {item.badge === "overdue" && overdueCount > 0 ? (
                          <span
                            className={cn(
                              "inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-danger px-1.5 text-label-sm tabular-nums text-on-danger",
                              active && "bg-on-accent text-accent",
                              collapsed && "lg:hidden",
                            )}
                          >
                            {overdueCount}
                          </span>
                        ) : null}
                        {item.badge === "overdue" && collapsed && overdueCount > 0 ? (
                          <span
                            className="absolute right-2 top-2 hidden h-1.5 w-1.5 rounded-full bg-danger lg:block"
                            aria-hidden="true"
                          />
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className={cn("shrink-0 border-t border-sidebar-border p-3", collapsed && "lg:px-2")}>
          <Link
            href="/settings"
            onClick={onCloseMobile}
            className={cn(
              "flex items-center gap-3 rounded px-2 py-2 transition-colors hover:bg-sidebar-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
              collapsed && "lg:justify-center",
            )}
            title={collapsed ? "Rajesh Patel — Owner / Admin" : undefined}
          >
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent font-title text-title-sm text-on-accent">
              RP
            </span>
            <span className={cn("min-w-0 flex-1", collapsed && "lg:hidden")}>
              <span className="block truncate font-title text-title-sm text-on-sidebar">Rajesh Patel</span>
              <span className="block truncate font-body text-body-sm text-sidebar-muted">Owner / Admin</span>
            </span>
            <ChevronLeft
              className={cn("h-4 w-4 rotate-180 text-sidebar-muted", collapsed && "lg:hidden")}
              aria-hidden="true"
            />
          </Link>
        </div>
      </aside>
    </>
  );
}
