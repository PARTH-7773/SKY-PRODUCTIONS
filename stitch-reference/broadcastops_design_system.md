---
name: "BroadcastOps — Design System"
description: "A clean, high-trust B2B SaaS design system for sports broadcasting operations, project costing, and financial management in INR."
---

## Overview

BroadcastOps is a centralized B2B SaaS operations and financial management platform built for sports broadcasting and event production companies. The interface pairs a deep navy navigation anchor with crisp white surfaces, subtle slate borders, and electric blue primary actions to deliver the clarity of a serious financial and operational control tower.

The design system prioritizes scannability, numerical precision (`tabular-nums`), and calm hierarchy over decorative flair. Statuses, budgets, and overdue receivables communicate immediately through restrained semantic badges and structured tables—never excessive gradients, glassmorphism, or gaming-style visuals.

## Colors

The palette is anchored by **Deep Navy (`#111827`)** for the persistent sidebar and primary typography, **Slate (`#334155`)** for secondary labels and supporting structure, and **Electric Blue (`#2563EB`)** for primary actions, active states, and interactive links. Content sits on a **Light Grey (`#F8FAFC`)** canvas with **White (`#FFFFFF`)** cards separated by **Subtle Border (`#E2E8F0`)** hairlines.

- **Deep Navy (`primary` / `sidebar`):** Anchors navigation and high-emphasis headings.
- **Electric Blue (`accent`):** Reserved for primary CTAs, active navigation pills, and focus rings.
- **Semantic Statuses (`success`, `warning`, `danger`):** Used strictly for tournament progress, payment collection, budget variance, and overdue invoice alerts—always paired with a text label or icon.

```yaml
colors:
  primary: "#111827"
  on-primary: "#FFFFFF"
  secondary: "#334155"
  on-secondary: "#FFFFFF"
  accent: "#2563EB"
  on-accent: "#FFFFFF"
  accent-hover: "#1D4ED8"
  accent-surface: "#EFF6FF"
  on-accent-surface: "#1E40AF"
  background: "#F8FAFC"
  on-background: "#111827"
  surface: "#FFFFFF"
  on-surface: "#111827"
  surface-muted: "#F1F5F9"
  on-surface-muted: "#475569"
  surface-subtle: "#F8FAFC"
  on-surface-subtle: "#64748B"
  border: "#E2E8F0"
  border-strong: "#CBD5E1"
  sidebar: "#111827"
  on-sidebar: "#F8FAFC"
  sidebar-muted: "#94A3B8"
  sidebar-hover: "#1E293B"
  sidebar-border: "#1F2937"
  success: "#12883E"
  success-surface: "#DCFCE7"
  on-success-surface: "#166534"
  warning: "#A56A07"
  warning-surface: "#FEF3C7"
  on-warning-surface: "#92400E"
  danger: "#DC2626"
  on-danger: "#FFFFFF"
  danger-surface: "#FEE2E2"
  on-danger-surface: "#991B1B"
  info-surface: "#E0F2FE"
  on-info-surface: "#075985"
```

## Typography

**Inter** is used across all headlines, navigation, tables, and form controls for crisp legibility at dense financial data scales. **Red Hat Mono** is used for tournament IDs, invoice numbers, and reference codes. All currency figures (INR `₹`), percentages, and table numbers use `tabular-nums` so columns align vertically.

```yaml
typography:
  headline-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.3px
  headline-sm:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  title-sm:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

BroadcastOps uses a **desktop-first responsive shell** targeting `1440px` and `1280px` viewports, with graceful adaptation to `768px` tablet (collapsible sidebar) and `375px` mobile (compact drawer navigation and stacked cards).

- **Sidebar:** Fixed `256px` (`w-64`) dark navy rail on desktop, collapsible via top-bar toggle or drawer on smaller screens.
- **Top Navbar:** `64px` (`h-16`) white header with breadcrumbs, page title, global search, notifications, quick action button, and admin profile menu.
- **Spacing Scale:** Built on a strict `4px` / `8px` grid. Use `24px` (`gutter-lg`) between dashboard sections and `16px`–`20px` inside cards.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 24px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is achieved through **crisp `1px` borders (`#E2E8F0`)** on white `#FFFFFF` surfaces against the `#F8FAFC` page canvas, paired with ultra-subtle ambient shadows (`shadow-sm`) on cards and dropdowns. Avoid heavy drop shadows, glassmorphism, or backdrop blurs.

## Shapes

Clean, restrained corner radii signal modern SaaS precision: `8px` (`DEFAULT`) for buttons, inputs, and table containers; `12px` (`md`) for KPI cards and panels; `9999px` (`full`) for status pills and avatars.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and functional (`150ms ease-out` for hover, focus, and state changes; `200ms` for drawers and modals). No decorative loops or bounce animations.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone:** Direct, operational, and financially precise. Write for a busy company owner reviewing numbers and approving logistics.
- **Capitalisation:** Sentence case for table headers, form labels, and descriptions; Title Case for navigation items, page titles, and tournament names.
- **Action Labels:** Use clear verb-noun pairs (`Create Tournament`, `Generate Invoice`, `Record Payment`, `Submit for Approval`).
- **Currency & Numbers:** All monetary amounts use Indian Rupee formatting with Indian comma grouping (`₹1,85,000`, `₹2,75,000`, `₹12,45,000`) and `tabular-nums`. Dates use `DD MMM YYYY` (e.g., `18 Dec 2026`).
- **Do's and Don'ts:**
  - **Do** keep organizer and sponsor invoices visually distinct.
  - **Do** distinguish Company Owned vs. Rented equipment clearly.
  - **Don't** use gradients, neon accents, or sports-fan graphics.
  - **Don't** calculate profit from cash received minus cash expenses; always show Recognized Revenue minus Actual Project Expenses.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
