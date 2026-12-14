# Documentation Index

SKY PRODUCTIONS — backend, database and API integration.

| Document                                                   | Purpose                                     |
| ---------------------------------------------------------- | ------------------------------------------- |
| [frontend-audit.md](./frontend-audit.md)                   | What the existing Next.js app actually does |
| [backend-architecture.md](./backend-architecture.md)       | NestJS modular monolith design              |
| [database-design.md](./database-design.md)                 | Prisma/PostgreSQL schema and constraints    |
| [api-documentation.md](./api-documentation.md)             | REST API contract                           |
| [api-integration-mapping.md](./api-integration-mapping.md) | Screen-by-screen frontend wiring            |
| [business-workflows.md](./business-workflows.md)           | Enquiry → cash operating model              |
| [financial-rules.md](./financial-rules.md)                 | Paise, allocations, profit vs cash          |
| [security-plan.md](./security-plan.md)                     | Auth, RBAC, uploads, headers, secrets       |
| [testing-plan.md](./testing-plan.md)                       | Unit/integration/e2e matrix                 |
| [implementation-progress.md](./implementation-progress.md) | Current phase, blockers, next task          |

**Status:** Phase 1 (audit) complete. Phase 2 (backend foundation) in progress.
**Database:** Neon PostgreSQL; credentials are never committed.
