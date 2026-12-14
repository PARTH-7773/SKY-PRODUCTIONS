# SKY PRODUCTIONs

Sports Broadcasting Business Management System

SKY PRODUCTIONs is a web-based business management system for sports
broadcasting operations. It helps manage enquiries, tournaments,
technical requirements, equipment, vendors, team members, budgets,
quotations, project execution, expenses, invoices, payments, and
reports.

> **Current status:** The frontend uses Next.js with demo data. Its
> current state management is React Context + localStorage. The backend
> is planned as a separate Node.js/NestJS application with PostgreSQL
> and Prisma.

## Business Modules

  Module                   Purpose
  ------------------------ --------------------------------------------
  Dashboard                Business and project overview
  Enquiries                Incoming organizer enquiries
  Tournaments              Tournament and project management
  Technical Requirements   Broadcasting service and resource planning
  Equipment                Owned equipment and availability
  Vendors & Team           Vendors, employees, and crew
  Budgets                  Estimated project costs
  Quotations               Negotiated prices and quotation revisions
  Execution                Project delivery tracking
  Expenses                 Actual project expenses
  Invoices                 Organizer and sponsor billing
  Payments                 Payment recording and allocation
  Pending Payments         Outstanding invoices and follow-ups
  Reports                  Operational and financial analytics
  Settings                 Application configuration

## Technology Stack

### Current Frontend

  Layer                 Technology
  --------------------- -------------------------------------------------------
  Framework             Next.js 15.5.29 (App Router, React Server Components)
  UI Runtime            React 19.1.0, React DOM 19.1.0
  Language              TypeScript 5 (strict mode)
  Styling               Tailwind CSS 3.4.19
  UI Components         shadcn/ui-style primitives, Radix UI, CVA
  Icons                 Lucide React
  Charts                Recharts 3
  Tables                TanStack Table v8
  Forms                 React Hook Form 7
  Validation            Zod 3, `@hookform/resolvers`
  Notifications         Sonner
  Utilities             date-fns, clsx, tailwind-merge
  Excel Utilities       xlsx
  State / Persistence   React Context + localStorage (demo data only)
  Fonts                 Inter + Red Hat Mono via Google Fonts

### Planned Backend

  Layer               Technology
  ------------------- ----------------------------------------
  Runtime             Node.js
  Language            TypeScript
  Framework           NestJS
  API                 REST
  Database            PostgreSQL
  ORM                 Prisma
  Authentication      JWT with secure refresh-token handling
  File Storage        AWS S3 or Cloudflare R2
  API Documentation   Swagger / OpenAPI

The backend stack above is planned, not represented as already
implemented.

## State Management

The current frontend does **not** use Zustand or Redux.

-   **React Context:** shared client-side application state.
-   **React `useState`:** local component state.
-   **localStorage:** demo data and suitable browser preferences.
-   **TanStack Query:** recommended for future API/server state
    integration.
-   **React Hook Form:** form state and submission.
-   **Zod:** form validation.

Keep the existing React Context architecture. Do not introduce Zustand
without a specific requirement. Once the NestJS backend is connected,
use TanStack Query for fetching, caching, and synchronizing API data.
PostgreSQL should be the source of truth for persistent business
records.

## Intended Repository Architecture

``` text
sky-productions/
├── frontend/                 # Current Next.js application
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── providers/
│   │   ├── store/
│   │   └── styles/
│   └── package.json
│
├── backend/                  # Planned NestJS application
│   ├── prisma/
│   └── src/
│       ├── common/
│       ├── config/
│       ├── database/
│       ├── modules/
│       └── main.ts
│
├── docs/
├── stitch-reference/
└── README.md
```

This is the intended organization, not a claim that every folder already
exists. Adapt paths to the actual repository and do not move or
overwrite working files just to match this example.

### Suggested Backend Modules

`auth`, `users`, `parties`, `enquiries`, `tournaments`, `matches`,
`sponsors`, `services`, `requirements`, `equipment`, `rentals`,
`employees`, `vendors`, `resource-assignments`, `budgets`, `quotations`,
`execution`, `expenses`, `invoices`, `payments`, `payment-allocations`,
`follow-ups`, `reports`, `attachments`, and `audit-logs`.

## Getting Started

### Prerequisites

-   Node.js version supported by the installed Next.js version
-   pnpm (if used by the repository)
-   Git

PostgreSQL and Prisma will also be required when backend development
begins.

### Install frontend dependencies

``` bash
cd frontend
pnpm install
```

If the frontend folder has a different name, run the command from the
actual frontend directory.

### Configure environment

Create a local environment file using the repository's example file, if
available:

``` bash
cp .env.example .env.local
```

Do not commit secrets or credentials.

### Run the frontend

``` bash
pnpm dev
```

Open the local URL printed in the terminal. Next.js commonly uses
`http://localhost:3000`.

### Build for production

``` bash
pnpm build
pnpm start
```

Run these commands from the frontend directory.

## Environment Variables

Example frontend setting for future API integration:

``` env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```

Example backend settings for when the backend is implemented:

``` env
PORT=4000
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/sky_productions
JWT_ACCESS_SECRET=replace-with-a-secure-secret
JWT_REFRESH_SECRET=replace-with-a-secure-secret
```

Use unique secure secrets outside source control. Never expose private
backend secrets through `NEXT_PUBLIC_` variables.

## Common Scripts

The actual commands depend on the scripts in `frontend/package.json`.

  Command            Purpose
  ------------------ --------------------------------------
  `pnpm dev`         Start frontend development server
  `pnpm build`       Create production build
  `pnpm start`       Start production server
  `pnpm lint`        Run lint checks, if configured
  `pnpm typecheck`   Run TypeScript checks, if configured

## Business and Financial Rules

Keep these values separate:

-   **Estimated cost:** expected cost in the budget.
-   **Quotation amount:** negotiated customer price.
-   **Actual expenses:** costs incurred delivering the project.
-   **Invoice total:** amount billed to an organizer or sponsor.
-   **Received payments:** money actually received.
-   **Outstanding amount:** invoice balance after allocated payments.
-   **Actual project profit:** recognized revenue minus actual project
    cost.

Core calculations:

``` text
Outstanding Amount = Invoice Total - Allocated Payments
Actual Project Profit = Recognized Revenue - Actual Project Cost
```

Do not calculate project profit as cash received minus cash expenses.
Cash flow and project profitability are different measurements.

Financial integrity requirements:

-   Store monetary values as integer paise, not floating-point values.
-   Support multiple invoices per tournament.
-   Support partial payments and installments.
-   Allow one payment to be allocated across multiple invoices.
-   Maintain payment allocation records.
-   Reverse or adjust posted payments instead of silently deleting
    financial history.
-   Preserve quotation revisions and invoice correction history.
-   Keep organizer and sponsor billing distinguishable.

## Development Guidelines

1.  Use TypeScript strict mode.
2.  Follow existing project conventions and folder organization.
3.  Build reusable UI components and organize code by feature.
4.  Keep UI state separate from backend server data.
5.  Use React Hook Form and Zod for forms and validation.
6.  Use consistent INR formatting and `DD MMM YYYY` date presentation
    where appropriate.
7.  Provide loading, empty, success, and error states.
8.  Preserve financial history and auditability.
9.  Do not replace React Context with Zustand.
10. Do not overwrite working code when adding features.

## Roadmap

### Frontend

-   [x] Establish frontend technology stack.
-   [x] Establish React Context + localStorage demo-state approach.
-   [ ] Complete and verify all business module screens.
-   [ ] Test navigation, forms, responsive layouts, and interactions.

### Backend

-   [ ] Create NestJS application.
-   [ ] Configure PostgreSQL and Prisma.
-   [ ] Create migrations and seed data.
-   [ ] Implement authentication and authorization.
-   [ ] Implement business module APIs.
-   [ ] Add API validation, error handling, and Swagger documentation.

### Integration and Release

-   [ ] Connect frontend to NestJS APIs.
-   [ ] Add TanStack Query for server state.
-   [ ] Implement Excel import/export.
-   [ ] Implement PDF generation.
-   [ ] Add automated and financial validation tests.
-   [ ] Configure deployment, backups, and monitoring.

## Project Information

-   **Product:** SKY PRODUCTIONs
-   **Application:** Sports Broadcasting Business Management System
-   **Current frontend directory:** `/frontend` (as identified in the
    current project stack information)
-   **Current state management:** React Context + localStorage for demo
    data
-   **Zustand:** Not currently used and not required
-   **Planned backend:** Node.js + NestJS + TypeScript
-   **Planned database:** PostgreSQL
-   **Currency:** Indian Rupee (INR, ₹)

## License

Add the project's selected license here before public distribution.
