# Balance — Accounting Management System

A multi-tenant accounting workspace for chart of accounts, double-entry journal entries, posting controls and trial-balance reporting.

## Current capabilities
- Neon Auth sign-in and server-side JWT verification.
- Tenant-scoped chart of accounts and accounting periods.
- Account creation for authorised finance roles.
- Draft journal creation with debit and credit lines.
- Server-side validation that journal entries balance.
- Journal posting for authorised finance users.
- Posting checks require an open accounting period and at least two balanced lines with positive debit total.
- Journal and period rows are locked during posting checks.
- Posting identity and timestamp are recorded.
- Trial balance report based on posted journal lines, with optional period filter.
- Draft and reversed entries are excluded from trial-balance totals.

## Core workflow
1. Configure the chart of accounts and accounting periods.
2. Create a draft journal with debit and credit lines.
3. Review the journal for correctness.
4. An authorised accountant/approver posts it while the accounting period is open.
5. Review debit/credit balances in the trial-balance report.

The current journal entry form creates a balanced two-line draft. This is an early accounting workflow, not a complete general ledger product.

## Roles and security
Current roles include owner, accountant and bookkeeper, with posting permission limited to authorised finance roles/approvers. APIs verify Neon Auth JWTs and scope records to the user's organisation. Multiple organisation memberships fail closed pending an explicit selector.

## Technology
React, TypeScript, Vite, serverless TypeScript API routes, Neon Postgres and Neon Auth. The build includes TypeScript checking of API source before Vite bundling.

## Local development
Requirements: Node.js 22+ and npm.

```bash
git clone https://github.com/juanix1/accounting-management-system.git
cd accounting-management-system
npm install
npm run dev
npm run build
```

## Environment variables
- `VITE_NEON_AUTH_URL` — browser-facing Neon Auth endpoint.
- `DATABASE_URL` — server-only Neon Postgres connection string.
- `NEON_AUTH_JWKS_URL` — token verification JWKS URL.
- `NEON_AUTH_ISSUER` — expected JWT issuer.

Use this project's dedicated Neon development branch. Never expose database credentials in client-side variables.

## API overview
- `POST /api/create-record` — create supported chart-of-account records.
- `POST /api/create-journal` — create a balanced draft journal.
- `POST /api/post-journal` — validate and post an eligible journal.
- `GET /api/trial-balance?period_id=...` — return posted debit/credit totals for the selected period.

Protected endpoints require a valid bearer token and enforce tenant and role checks.

## Verification and limitations
The development branch passed `tsc --noEmit` and Vite production build checks. Selected SQL statements passed non-executing PostgreSQL EXPLAIN checks. These are not a substitute for accountant review, reconciled financial data or authenticated end-to-end tests.

## Planned work
Bank statement import and reconciliation; accounts receivable/payable; invoices and bills; period close/lock controls; audit review; profit-and-loss and balance-sheet reports; multi-currency/tax policy where required; explicit organisation selector; automated financial and tenant-isolation tests.

## Project status
Active development on `development`. It is not yet a complete or production-certified accounting package.

## Workspace selection and automated checks

After sign-in, the application loads the user's workspace memberships and displays a workspace selector with each workspace name and role. Protected interface requests send the active workspace in the `x-workspace-id` header. Protected API handlers verify the bearer token, require exactly one membership matching the selected workspace, and use the verified membership scope for tenant-owned data operations. Missing or non-member workspace selections fail closed.

GitHub Actions runs on pushes to `development` and pull requests targeting `development`. It runs the workspace security regression checks, the TypeScript/Vite production build, and a local built-application HTTP smoke test. These automated checks do not replace authenticated end-to-end tests against a live Neon database.
