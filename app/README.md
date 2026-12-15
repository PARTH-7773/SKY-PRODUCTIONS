# SKY PRODUCTIONS

Sports Broadcasting Business Management System

SKY PRODUCTIONs is a web-based business management system for sports
broadcasting operations. It helps manage enquiries, tournaments,
technical requirements, equipment, vendors, team members, budgets,
quotations, project execution, expenses, invoices, payments, and
reports.

> **Current status:** The frontend (Next.js 15 + React 19) is built and
> verified, currently using demo data via React Context + localStorage.
> The backend (NestJS 12 + Prisma 6 + Neon PostgreSQL) is scaffolded and
> builds, but **no migration or seed has been applied** yet. See
> `docs/implementation-progress.md` for the current blocker and next steps.

## Business Modules

Module Purpose

---

Dashboard Business and project overview
Enquiries Incoming organizer enquiries
Tournaments Tournament and project management
Technical Requirements Broadcasting service and resource planning
Equipment Owned equipment and availability
Vendors & Team Vendors, employees, and crew
Budgets Estimated project costs
Quotations Negotiated prices and quotation revisions
Execution Project delivery tracking
Expenses Actual project expenses
Invoices Organizer and sponsor billing
Payments Payment recording and allocation
Pending Payments Outstanding invoices and follow-ups
Reports Operational and financial analytics
Settings Application configuration

## Technology Stack

### Current Frontend

Layer Technology

---

Framework Next.js 15.5.29 (App Router, React Server Components)
UI Runtime React 19.1.0, React DOM 19.1.0
Language TypeScript 5 (strict mode)
Styling Tailwind CSS 3.4.19
UI Components shadcn/ui-style primitives, Radix UI, CVA
Icons Lucide React
Charts Recharts 3
Tables TanStack Table v8
Forms React Hook Form 7
Validation Zod 3, `@hookform/resolvers`
Notifications Sonner
Utilities date-fns, clsx, tailwind-merge
Excel Utilities planned (ExcelJS on the backend)
State / Persistence React Context + localStorage (demo data only)
Fonts Inter + Red Hat Mono via Google Fonts

### Backend (foundation implemented)

Layer Technology

---

Runtime Node.js 24 LTS
Language TypeScript 6 (strict mode)
Framework NestJS 12
API REST `/api/v1`
Database Neon Serverless PostgreSQL
ORM Prisma 6.19.3 (pinned; Prisma 7+ needs an ESM/driver-adapter migration)
Authentication JWT access token + HttpOnly refresh cookie (Phase 3)
File Storage AWS S3 or Cloudflare R2 (planned)
API Documentation Swagger / OpenAPI at `/api/docs`
Rate limiting `express-rate-limit` (middleware)

The backend foundation (schema, config validation, envelopes, health
checks, Swagger, build) exists; business modules are not implemented yet.

## State Management

The current frontend does **not** use Zustand or Redux.

- **React Context:** shared client-side application state.
- **React `useState`:** local component state.
- **localStorage:** demo data and suitable browser preferences.
- **TanStack Query:** recommended for future API/server state
  integration.
- **React Hook Form:** form state and submission.
- **Zod:** form validation.

Keep the existing React Context architecture. Do not introduce Zustand
without a specific requirement. Once the NestJS backend is connected,
use TanStack Query for fetching, caching, and synchronizing API data.
PostgreSQL should be the source of truth for persistent business
records.

## Intended Repository Architecture

```text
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
├── backend/                  # NestJS application (foundation)
│   ├── prisma/
│   │   └── schema.prisma
│   └── src/
│       ├── common/
│       ├── config/
│       ├── database/
│       ├── health/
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

- Node.js version supported by the installed Next.js version
- Node.js 24 LTS for the backend (Nest 12)
- npm for the frontend; pnpm 12 via corepack for the backend
- Git
- A Neon PostgreSQL database (pooled URL for the app, direct URL for migrations)

### Install frontend dependencies

```bash
cd frontend
npm install
```

### Install backend dependencies

```bash
cd backend
corepack enable
corepack pnpm install
```

### Configure environment

Frontend: create `.env.local` with the API base URL.

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
```

Backend: copy the template and fill in real values (never commit `.env`).

```bash
cd backend
cp .env.example .env
```

Do not commit secrets or credentials.

### Run the frontend

```bash
cd frontend
npm run dev
```

Open the local URL printed in the terminal. Next.js commonly uses
`http://localhost:3000`.

### Run the backend

```bash
cd backend
corepack pnpm start:dev
```

The API listens on the `PORT` set in `backend/.env` (default example: 4000;
the current local value is 5050). Swagger is at `/api/docs` on the same
port. Keep `NEXT_PUBLIC_API_URL` pointed at that exact port.

### Build for production

```bash
cd frontend
npm run build
npm start
```

```bash
cd backend
corepack pnpm build
corepack pnpm start:prod
```

## Environment Variables

Example frontend setting:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
```

Backend settings (see `backend/.env.example`):

```env
NODE_ENV=development
PORT=4000   # must match the port in NEXT_PUBLIC_API_URL
API_PREFIX=api/v1
FRONTEND_URL=http://localhost:3000
DATABASE_URL=postgresql://USER:PASSWORD@ep-xxxx-pooler.region.aws.neon.tech/DB?sslmode=require
DIRECT_URL=postgresql://USER:PASSWORD@ep-xxxx.region.aws.neon.tech/DB?sslmode=require
JWT_ACCESS_SECRET=replace-with-a-secure-secret
JWT_REFRESH_SECRET=replace-with-a-secure-secret
```

Use unique secure secrets outside source control. Never expose private
backend secrets through `NEXT_PUBLIC_` variables. The application uses
the pooled URL; migrations use the direct URL.

## Common Scripts

Frontend (run from `frontend/`):

Command Purpose

---

`npm run dev` Start frontend development server
`npm run build` Create production build
`npm run start` Start production server
`npm run lint` Run ESLint
`npm run typecheck` Run TypeScript checks

Backend (run from `backend/`):

Command Purpose

---

`corepack pnpm start:dev` Start API in watch mode
`corepack pnpm build` Compile the API
`corepack pnpm typecheck` Run TypeScript checks
`corepack pnpm lint` Run ESLint
`corepack pnpm test` Run unit tests
`corepack pnpm test:e2e` Run Supertest e2e tests
`corepack pnpm prisma:validate` Validate the Prisma schema
`corepack pnpm prisma:migrate -- --name init` Apply a migration (needs `DIRECT_URL`)
`corepack pnpm prisma:seed` Seed initial data

## Business and Financial Rules

Keep these values separate:

- **Estimated cost:** expected cost in the budget.
- **Quotation amount:** negotiated customer price.
- **Actual expenses:** costs incurred delivering the project.
- **Invoice total:** amount billed to an organizer or sponsor.
- **Received payments:** money actually received.
- **Outstanding amount:** invoice balance after allocated payments.
- **Actual project profit:** recognized revenue minus actual project
  cost.

Core calculations:

```text
Outstanding Amount = Invoice Total - Allocated Payments
Actual Project Profit = Recognized Revenue - Actual Project Cost
```

Do not calculate project profit as cash received minus cash expenses.
Cash flow and project profitability are different measurements.

Financial integrity requirements:

- Store monetary values as integer paise, not floating-point values.
- Support multiple invoices per tournament.
- Support partial payments and installments.
- Allow one payment to be allocated across multiple invoices.
- Maintain payment allocation records.
- Reverse or adjust posted payments instead of silently deleting
  financial history.
- Preserve quotation revisions and invoice correction history.
- Keep organizer and sponsor billing distinguishable.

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

- [x] Establish frontend technology stack.
- [x] Establish React Context + localStorage demo-state approach.
- [ ] Complete and verify all business module screens.
- [ ] Test navigation, forms, responsive layouts, and interactions.

### Backend

- [x] Create NestJS application.
- [x] Configure Prisma schema and environment validation.
- [x] Add API envelopes, error handling, validation, request IDs, rate limiting.
- [x] Add health checks and Swagger documentation.
- [x] Add money utilities and initial unit/e2e tests.
- [ ] Create migrations and seed data (blocked: database target).
- [ ] Implement authentication and authorization.
- [ ] Implement business module APIs.

### Integration and Release

- [ ] Connect frontend to NestJS APIs.
- [ ] Add TanStack Query for server state.
- [ ] Implement Excel import/export.
- [ ] Implement PDF generation.
- [ ] Add automated and financial validation tests.
- [ ] Configure deployment, backups, and monitoring.

## Project Information

- **Product:** SKY PRODUCTIONs
- **Application:** Sports Broadcasting Business Management System
- **Current frontend directory:** `/frontend` (as identified in the
  current project stack information)
- **Current state management:** React Context + localStorage for demo
  data
- **Zustand:** Not currently used and not required
- **Backend:** Node.js + NestJS + TypeScript (foundation implemented)
- **Database:** Neon PostgreSQL (schema ready; migration pending)
- **Currency:** Indian Rupee (INR, ₹); stored as integer paise

## License

Add the project's selected license here before public distribution.
