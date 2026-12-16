import {
  AlertTriangle,
  BarChart3,
  Calculator,
  Camera,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Mail,
  Package,
  ReceiptText,
  Settings,
  Trophy,
  Users,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: "overdue" | "pending";
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const navigation: NavGroup[] = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Sales & Projects",
    items: [
      { label: "Enquiries", href: "/enquiries", icon: Mail },
      { label: "Tournaments", href: "/tournaments", icon: Trophy },
      { label: "Requirements Planner", href: "/requirements", icon: ClipboardList },
      { label: "Project Execution", href: "/execution", icon: Wrench },
    ],
  },
  {
    label: "Resources",
    items: [
      { label: "Equipment & Inventory", href: "/equipment", icon: Package },
      { label: "Vendors & Team", href: "/vendors-team", icon: Users },
    ],
  },
  {
    label: "Finance",
    items: [
      { label: "Budget Estimation", href: "/budgets", icon: Calculator },
      { label: "Quotations", href: "/quotations", icon: FileText },
      { label: "Invoices", href: "/invoices", icon: ReceiptText },
      { label: "Payments", href: "/payments", icon: Wallet },
      { label: "Pending Payments", href: "/pending-payments", icon: AlertTriangle, badge: "overdue" },
      { label: "Reports & Analytics", href: "/reports", icon: BarChart3 },
    ],
  },
  {
    label: "System",
    items: [{ label: "Settings", href: "/settings", icon: Settings }],
  },
];

export interface PageMeta {
  title: string;
  breadcrumbs: { label: string; href?: string }[];
}

const baseCrumb = { label: "Dashboard", href: "/dashboard" };

export const pageMeta: Record<string, PageMeta> = {
  "/dashboard": { title: "Business Overview", breadcrumbs: [{ label: "Dashboard" }] },
  "/enquiries": { title: "Enquiries", breadcrumbs: [baseCrumb, { label: "Enquiries" }] },
  "/tournaments": { title: "Tournament Management", breadcrumbs: [baseCrumb, { label: "Tournaments" }] },
  "/tournaments/new": {
    title: "Create Tournament",
    breadcrumbs: [baseCrumb, { label: "Tournaments", href: "/tournaments" }, { label: "Create" }],
  },
  "/requirements": {
    title: "Technical Requirements Planner",
    breadcrumbs: [baseCrumb, { label: "Tournaments", href: "/tournaments" }, { label: "Requirements" }],
  },
  "/equipment": {
    title: "Equipment & Inventory",
    breadcrumbs: [baseCrumb, { label: "Resources" }, { label: "Equipment" }],
  },
  "/vendors-team": {
    title: "Vendors & Team",
    breadcrumbs: [baseCrumb, { label: "Resources" }, { label: "Vendors & Team" }],
  },
  "/budgets": {
    title: "Budget Estimation",
    breadcrumbs: [baseCrumb, { label: "Finance" }, { label: "Budget Estimation" }],
  },
  "/quotations": {
    title: "Quotation Management",
    breadcrumbs: [baseCrumb, { label: "Finance" }, { label: "Quotations" }],
  },
  "/execution": {
    title: "Project Execution",
    breadcrumbs: [baseCrumb, { label: "Projects" }, { label: "Execution" }],
  },
  "/invoices": {
    title: "Invoice Management",
    breadcrumbs: [baseCrumb, { label: "Finance" }, { label: "Invoices" }],
  },
  "/payments": {
    title: "Payment Management",
    breadcrumbs: [baseCrumb, { label: "Finance" }, { label: "Payments" }],
  },
  "/pending-payments": {
    title: "Accounts Receivable & Pending Payments",
    breadcrumbs: [baseCrumb, { label: "Finance" }, { label: "Pending Payments" }],
  },
  "/reports": {
    title: "Reports & Analytics",
    breadcrumbs: [baseCrumb, { label: "Reports & Analytics" }],
  },
  "/settings": { title: "Settings", breadcrumbs: [baseCrumb, { label: "Settings" }] },
};

export function getPageMeta(pathname: string): PageMeta {
  if (pageMeta[pathname]) return pageMeta[pathname];
  if (/^\/tournaments\/[^/]+$/.test(pathname)) {
    return {
      title: "Tournament Detail",
      breadcrumbs: [baseCrumb, { label: "Tournaments", href: "/tournaments" }, { label: "Detail" }],
    };
  }
  return { title: "SKY PRODUCTIONs", breadcrumbs: [{ label: "Dashboard", href: "/dashboard" }] };
}

export const globalSearchRows = [
  { label: "Ahmedabad Premier Box Cricket League", meta: "TRN-2026-014", href: "/tournaments/TRN-2026-014" },
  { label: "Gujarat Corporate Cricket Championship", meta: "TRN-2026-015", href: "/tournaments/TRN-2026-015" },
  { label: "INV-2026-041 — Patel Sports Ventures", meta: "Invoice", href: "/invoices" },
  { label: "QT-2026-031 — Ahmedabad Premier Box Cricket League", meta: "Quotation", href: "/quotations" },
  { label: "Surat Night Box Cricket Fiesta", meta: "ENQ-2026-089", href: "/enquiries" },
];
