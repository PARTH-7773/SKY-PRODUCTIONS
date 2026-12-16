"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  ChevronDown,
  ChevronRight,
  FileText,
  LogOut,
  Mail,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ReceiptText,
  Search,
  Settings,
  Trophy,
  UserRound,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { getPageMeta } from "@/constants/navigation";
import { useDemoStore } from "@/providers/demo-store";
import { invoiceIsOverdue, invoiceOutstanding } from "@/lib/selectors";
import { formatINR } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface AppHeaderProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenMobile: () => void;
}

interface SearchResult {
  label: string;
  meta: string;
  href: string;
  icon: LucideIcon;
}

export function AppHeader({ collapsed, onToggleCollapse, onOpenMobile }: AppHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data } = useDemoStore();
  const meta = getPageMeta(pathname);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const overdueInvoices = data.invoices.filter((invoice) => invoiceIsOverdue(invoice) && invoiceOutstanding(invoice) > 0);
  const maintenanceCount = data.equipment.filter((item) => item.condition === "Maintenance").length;

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const tournaments = data.tournaments
      .filter((item) => `${item.name} ${item.code} ${item.organizer} ${item.city}`.toLowerCase().includes(q))
      .slice(0, 4)
      .map((item) => ({
        label: item.name,
        meta: `${item.code} • ${item.sport}`,
        href: `/tournaments/${item.code}`,
        icon: Trophy,
      }));
    const invoices = data.invoices
      .filter((item) => `${item.number} ${item.billedParty} ${item.tournamentName}`.toLowerCase().includes(q))
      .slice(0, 3)
      .map((item) => ({
        label: `${item.number} — ${item.billedParty}`,
        meta: "Invoice",
        href: "/invoices",
        icon: ReceiptText,
      }));
    const enquiries = data.enquiries
      .filter((item) => `${item.id} ${item.tournamentName} ${item.organizer}`.toLowerCase().includes(q))
      .slice(0, 3)
      .map((item) => ({
        label: item.tournamentName,
        meta: item.id,
        href: "/enquiries",
        icon: Mail,
      }));
    return [...tournaments, ...invoices, ...enquiries].slice(0, 7);
  }, [data.enquiries, data.invoices, data.tournaments, query]);

  useEffect(() => {
    setSearchOpen(false);
    setQuery("");
  }, [pathname]);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing = target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
      if (event.key === "/" && !typing) {
        event.preventDefault();
        inputRef.current?.focus();
        setSearchOpen(true);
      }
      if (event.key === "Escape") setSearchOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const navigateTo = (href: string) => {
    setSearchOpen(false);
    setQuery("");
    router.push(href);
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-4 lg:px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMobile}
          className="rounded border border-border p-2 text-on-surface hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden rounded border border-border p-2 text-on-surface-muted hover:bg-surface-muted hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:inline-flex"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-pressed={collapsed}
        >
          {collapsed ? <PanelLeftOpen className="h-5 w-5" aria-hidden="true" /> : <PanelLeftClose className="h-5 w-5" aria-hidden="true" />}
        </button>
        <div className="flex min-w-0 flex-col">
          <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-body-sm text-on-surface-subtle sm:flex">
            {meta.breadcrumbs.map((crumb, index) => (
              <span key={`${crumb.label}-${index}`} className="flex items-center gap-1.5">
                {index > 0 ? <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                {crumb.href ? (
                  <Link href={crumb.href} className="hover:text-on-surface hover:underline">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className={index === meta.breadcrumbs.length - 1 ? "font-medium text-on-surface" : undefined}>
                    {crumb.label}
                  </span>
                )}
              </span>
            ))}
          </nav>
          <h1 className="truncate font-headline text-[17px] font-semibold leading-6 text-on-surface lg:text-headline-md">
            {meta.title}
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <div ref={searchRef} className="relative hidden items-center md:flex">
          <Search className="pointer-events-none absolute left-3 h-[18px] w-[18px] text-on-surface-subtle" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-controls="global-search-results"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            placeholder="Search tournaments, invoices..."
            aria-label="Global search"
            aria-expanded={searchOpen && query.length > 0}
            className="h-9 w-56 rounded border border-border bg-surface-subtle pl-9 pr-9 text-body-sm text-on-surface placeholder:text-on-surface-subtle focus:border-accent focus:bg-surface focus:outline-none focus:ring-1 focus:ring-accent lg:w-72"
          />
          <kbd className="pointer-events-none absolute right-2.5 hidden rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-mono-sm text-on-surface-subtle lg:block">
            /
          </kbd>
          {searchOpen && query.trim() ? (
            <div className="absolute left-0 top-full z-50 mt-1.5 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded border border-border bg-surface shadow-lg">
              {results.length > 0 ? (
                <ul id="global-search-results" className="max-h-80 overflow-y-auto py-1" role="listbox" aria-label="Search results">
                  {results.map((result) => {
                    const Icon = result.icon;
                    return (
                      <li key={`${result.href}-${result.label}`}>
                        <button
                          type="button"
                          onClick={() => navigateTo(result.href)}
                          className="flex w-full items-start gap-2.5 px-3 py-2 text-left transition-colors hover:bg-surface-muted focus-visible:bg-surface-muted focus-visible:outline-none"
                        >
                          <Icon className="mt-0.5 h-4 w-4 shrink-0 text-on-surface-subtle" aria-hidden="true" />
                          <span className="min-w-0">
                            <span className="block truncate font-title text-title-sm text-on-surface">{result.label}</span>
                            <span className="block truncate text-body-sm text-on-surface-subtle">{result.meta}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="px-3 py-6 text-center text-body-sm text-on-surface-subtle">No matches for “{query}”.</p>
              )}
            </div>
          ) : null}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Notifications${overdueInvoices.length ? `, ${overdueInvoices.length} overdue invoices` : ""}`}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded border border-border bg-surface text-on-surface-muted transition-colors hover:bg-surface-muted hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
              {overdueInvoices.length > 0 ? (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-danger" aria-hidden="true" />
              ) : null}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 p-0">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <p className="font-title text-title-sm text-on-surface">Notifications</p>
              <span className="rounded-full bg-danger-surface px-2 py-0.5 font-label text-label-sm text-on-danger-surface">
                {overdueInvoices.length} action{overdueInvoices.length === 1 ? "" : "s"}
              </span>
            </div>
            <div className="max-h-80 overflow-y-auto">
              {overdueInvoices.slice(0, 3).map((invoice) => (
                <DropdownMenuItem key={invoice.id} asChild className="rounded-none border-b border-border px-4 py-3">
                  <Link href="/pending-payments" className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
                    <span>
                      <span className="block font-title text-title-sm text-on-surface">{invoice.billedParty}</span>
                      <span className="block text-body-sm text-on-surface-subtle">
                        {invoice.number} • {formatINR(invoiceOutstanding(invoice))} overdue
                      </span>
                    </span>
                  </Link>
                </DropdownMenuItem>
              ))}
              <DropdownMenuItem asChild className="rounded-none border-b border-border px-4 py-3">
                <Link href="/equipment" className="flex items-start gap-2.5">
                  <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
                  <span>
                    <span className="block font-title text-title-sm text-on-surface">Equipment maintenance</span>
                    <span className="block text-body-sm text-on-surface-subtle">
                      {maintenanceCount} inventory item{maintenanceCount === 1 ? "" : "s"} currently flagged
                    </span>
                  </span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="rounded-none px-4 py-3">
                <Link href="/reports" className="flex items-start gap-2.5">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  <span>
                    <span className="block font-title text-title-sm text-on-surface">Monthly report ready</span>
                    <span className="block text-body-sm text-on-surface-subtle">November financial pack is available</span>
                  </span>
                </Link>
              </DropdownMenuItem>
            </div>
            <Link
              href="/pending-payments"
              className="block px-4 py-2.5 text-center font-label text-label-md text-accent hover:bg-surface-muted"
            >
              View pending payments
            </Link>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" className="gap-1.5 px-2.5 sm:px-3.5">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Quick Action</span>
              <ChevronDown className="hidden h-3.5 w-3.5 sm:block" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Create new</DropdownMenuLabel>
            <DropdownMenuItem asChild>
              <Link href="/tournaments/new">
                <Trophy /> Tournament
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/enquiries?action=add">
                <Mail /> Enquiry
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/quotations?action=create">
                <FileText /> Quotation
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/invoices?action=create">
                <ReceiptText /> Invoice
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/payments?action=record">
                <Wallet /> Record payment
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2 rounded p-1 transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              aria-label="Open admin menu"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-sidebar font-title text-title-sm text-on-sidebar">
                RP
              </span>
              <span className="hidden flex-col items-start xl:flex">
                <span className="font-title text-title-sm leading-tight text-on-surface">Rajesh Patel</span>
                <span className="text-label-md text-on-surface-subtle">Owner / Admin</span>
              </span>
              <ChevronDown className="hidden h-3.5 w-3.5 text-on-surface-subtle xl:block" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <div className="border-b border-border px-2.5 pb-2 pt-1.5">
              <p className="font-title text-title-sm text-on-surface">Rajesh Patel</p>
              <p className="text-body-sm text-on-surface-subtle">rajesh@skyproductions.in</p>
            </div>
            <DropdownMenuItem asChild>
              <Link href="/settings">
                <UserRound /> Profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/settings">
                <Settings /> Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="text-danger focus:bg-danger-surface focus:text-danger">
              <Link href="/login">
                <LogOut /> Sign out
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
