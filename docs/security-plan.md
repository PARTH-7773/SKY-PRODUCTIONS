# SKY PRODUCTIONs — Security Plan

**Assets:** business financial data, organizer/sponsor contacts, vendor rates, employee data,
credentials, uploaded documents, audit history.
**Trust boundary:** browser ↔ HTTPS API ↔ Neon PostgreSQL; object storage for attachments.
**Principle:** deny by default, least privilege, server-side enforcement, no secrets in the client.

---

## 1. Authentication

| Control | Decision |
|---|---|
| Password hashing | Argon2id, memory ≥ 64 MB, iterations ≥ 3, parallelism 1; per-hash salt; rehash on login if parameters change |
| Password policy | min 10 chars, not a breached/common password; no forced composition rules |
| Access token | JWT HS256 (32+ byte secret), 15 min, claims `sub`, `sid`, `roles`, `permissions`, `iat`, `exp` |
| Refresh token | 256-bit random opaque value, stored only as SHA-256 hash, 7 days |
| Refresh delivery | `HttpOnly; Secure (prod); SameSite=Strict; Path=/api/v1/auth` cookie |
| Access delivery | response body held **in memory** by the frontend; never localStorage |
| Rotation | every refresh revokes the old token and issues a new one in the same family |
| Reuse detection | presenting a revoked/rotated token revokes the entire family and audits the event |
| Logout | revokes family, clears cookie, clears client cache |
| Session revocation | per-user “revoke all sessions” revokes all active refresh tokens |
| Password reset | single-use hashed token, 30 min expiry, invalidates all sessions on success |
| Change password | requires current password; revokes other sessions |
| Failed logins | generic message, constant-time comparison, rate limit + progressive delay; optional lockout after 10 failures |
| MFA | not in initial scope; schema leaves room for `User.mfaSecret` later |

JWT secret rotation: support a `JWT_ACCESS_SECRET_PREVIOUS` during a short overlap window.

---

## 2. Authorization (RBAC)

- Tables: `UserRole`, `RolePermission`, `Permission`.
- Guards: global `JwtAuthGuard` + `PermissionsGuard`; `@Public()` only for
  login/refresh/forgot/reset/health/docs.
- Authorization is enforced in the API for every route; UI hiding is cosmetic.
- Ownership checks for attachments/notifications (users only see their own rows unless
  permission allows).

Permission matrix (initial):

| Area | Owner/Admin | Operations | Finance | Project | Staff |
|---|---|---|---|---|---|
| Users/roles/settings | full | — | — | — | — |
| Parties | full | read/write | read | read | — |
| Enquiries | full | write | read | read | — |
| Tournaments | full | write | read | read | read |
| Requirements | full | write | read | read | read |
| Equipment/rentals | full | write | read | read | — |
| Vendors/employees | full | write | read | read | — |
| Budgets | full | read | write/approve | read | — |
| Quotations | full | read | write/approve | read | — |
| Expenses | full | read | write/approve | read | — |
| Invoices | full | read | write/issue/cancel | read | — |
| Payments | full | — | post/reverse | read | — |
| Reports | full | read | read | read | — |
| Audit log | full | read | read | — | — |

Financial approvals, reversals, cancellations and settings are Owner/Finance only.

---

## 3. Input and output safety

- **Validation:** `class-validator` DTOs with whitelist + `forbidNonWhitelisted`; unknown fields
  rejected. Query params whitelisted per endpoint.
- **ORM safety:** Prisma parameterises queries. Raw SQL only in reviewed migrations/aggregations
  with `Prisma.sql` placeholders; never string-interpolated user input.
- **Mass assignment:** DTOs are explicit; no spreading `req.body` into Prisma.
- **XSS:** React escapes by default; `dangerouslySetInnerHTML` is not used. PDF/Excel templates
  HTML-escape user text. Content-Security-Policy restricts scripts in production.
- **CSRF:** access tokens are bearer-only; refresh/logout use `SameSite=Strict` plus an `Origin`
  allow-list check. No state-changing GET.
- **Response filtering:** Prisma `select` excludes `passwordHash`, token hashes, secrets; a global
  serializer also strips `password*` and `*Hash` fields.
- **Error hygiene:** production responses contain no stack traces, SQL, file paths or secrets;
  `requestId` maps to server logs.

---

## 4. Transport and headers

- HTTPS only in staging/production; HSTS with preload after validation.
- Helmet: `X-Content-Type-Options`, `X-Frame-Options/frame-ancestors`, `Referrer-Policy`,
  `Permissions-Policy`, CSP for API docs (Swagger needs relaxed script rules on `/api/docs`).
- CORS: exact origin from `FRONTEND_URL`, `credentials: true`, methods/headers allow-list.
- Body limits: 1 MB JSON, upload limits per endpoint.
- Server timeouts and request size guards at the reverse proxy.

---

## 5. Secrets and configuration

- `.env` is git-ignored; only `.env.example` is committed with placeholders.
- Neon credentials, JWT secrets and storage keys live in the hosting secret manager.
- No secret is ever sent to the frontend (`NEXT_PUBLIC_*` only for the API base URL).
- Startup validation fails if secrets are missing/short or if production uses development values.
- Database: application uses a dedicated role with DML rights; migrations use the owner/direct
  connection. No superuser for the app.
- Key rotation procedure documented for JWT, storage, and DB credentials.
- Logs redact `Authorization`, cookies, passwords, tokens, and long identifiers.

---

## 6. Rate limiting and abuse controls

| Scope | Limit |
|---|---|
| Global per IP | 100 req/min |
| Login | 10 attempts/min/IP, 5/min/email |
| Refresh | 30/min/IP |
| Forgot/reset password | 5/min/IP |
| Uploads | 10/min/user |
| Imports | 5/min/user |
| Report exports | 20/min/user |

Responses: `429 RATE_LIMITED` with `Retry-After`. Limits are configurable per environment.

---

## 7. File uploads and downloads

- Upload: multipart with size limit (e.g. 10 MB), extension + magic-byte MIME validation,
  randomized storage keys, original filename stored only as metadata.
- Allowed types: PDF, JPEG, PNG, WebP, XLSX, CSV, DOCX (per feature allow-list).
- Storage bucket is private; downloads use short-lived signed URLs or an authenticated streaming
  endpoint with entity-level authorization.
- No execution of uploaded content; optional malware scanning hook before availability.
- Receipts/contracts are financial documents: no public URLs, no directory listing.
- Local provider used only in development; production requires S3/R2 credentials.

---

## 8. Financial controls

- Every mutation requires an authenticated, authorized user; financial actions are audited.
- Transactions + row locks prevent over-allocation and double posting.
- Idempotency keys on payment/invoice creation prevent duplicate submission on retries.
- Posted payments/issued invoices are never deleted; reversals, credit notes and cancellations
  preserve history.
- No financial endpoint accepts client-computed totals; the server recomputes from items.
- Approval actions record actor, timestamp and note.

---

## 9. Audit logging

Recorded actions include login/logout/failed login, user/role changes, enquiry create/convert,
tournament status changes, requirement/budget/quotation approvals, quotation issue/accept,
invoice issue/cancel, payment post/allocate/reverse/refund, expense approve, settings changes and
financial corrections.

Each record: actor, action, entity type/id, timestamp, IP, user agent, request id, and a minimal
before/after diff. Never store passwords, tokens, full bank details or attachment contents.
Audit rows are append-only from the application’s perspective (no update/delete permissions).

---

## 10. Data protection and privacy

- Collect only business-required contact data; no payment card data is stored (bank reference
  strings only).
- Contact details are visible only to authorized roles.
- Backups: Neon point-in-time recovery; restore procedure tested before launch.
- Data retention: financial records retained per statutory requirements; soft-deleted masters
  can be purged only by an admin job after dependency checks.
- GDPR-style deletion requests are handled by anonymisation where law permits, never by deleting
  financial history.

---

## 11. Dependency and supply-chain security

- pnpm lockfile committed; deterministic CI installs (`--frozen-lockfile`).
- `pnpm audit` in CI (high/critical fail), Dependabot/Renovate for updates.
- No unmaintained packages; NestJS/Prisma pinned to compatible stable majors.
- Build artifacts and source maps not served publicly.
- Node.js LTS, patched.

---

## 12. Deployment checklist

- [ ] HTTPS + HSTS verified.
- [ ] Secrets injected, not committed; production secret lengths validated.
- [ ] CORS restricted to the real frontend origin.
- [ ] Cookies `Secure` + `SameSite=Strict`.
- [ ] Swagger disabled or auth-protected in production.
- [ ] DB role least-privilege; migrations use direct URL.
- [ ] Backups/PITR verified; restore drill completed.
- [ ] Rate limits active behind the proxy (real client IP handling).
- [ ] Audit log writable and queryable.
- [ ] Logs redact secrets and tokens.
- [ ] Dependency audit clean.
- [ ] Health checks monitored.

---

## 13. Known residual risks

- Single-tenant settings today; multi-tenant isolation would need a tenant key on every table.
- Email sending is disabled until a provider is configured; password reset tokens are surfaced
  only in development logs.
- No MFA in the initial release.
- PDF generation sandbox must be reviewed if Chromium is used (network/file access disabled).
