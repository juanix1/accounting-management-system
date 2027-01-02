# First operational implementation

Balance — live dashboard reads chart-of-accounts and journal status; authorized users can create chart-of-account entries. Journal posting and double-entry workflows remain to be implemented. Create endpoint: `POST /api/create-record` (accounts). Roles: owner, accountant, bookkeeper.

## Shared security controls

- Browser requests carry the signed-in user's Neon Auth bearer token.
- Server routes verify the token signature and issuer against the project's Neon Auth JWKS.
- The server resolves the user's membership in the product's own Neon development database.
- Queries and inserts are scoped to that membership's organisation or workspace.
- Create routes enforce product-specific membership roles and validate submitted fields.
- Database credentials remain server-side; no database secret is sent to the browser.

## Verification status

SQL query shapes and insert column sets were checked against the existing development-branch PostgreSQL schemas with non-executing EXPLAIN statements. The newest frontend and API changes still require a successful Vercel preview build and authenticated browser testing before they can be called deployed or end-to-end verified.

## Next-stage operational endpoint

`POST /api/create-journal` creates a balanced two-line draft journal inside an open accounting period. Posting controls, period close checks, audit and ledger reports remain to be added.

The new endpoint is committed on the development branch. It has not yet been deployed or browser-tested; the current verification is limited to schema inspection and non-executing SQL planning checks.

## Interface connection

The dashboard now includes a journal form populated from open periods and active accounts. It creates a balanced two-line draft, not a posted journal.

The form and API are committed to the development branch. The current deployment quota still prevents a fresh preview build, so this interface change has not yet been browser-tested.

## Journal posting control

`POST /api/post-journal` allows owners, accountants and approvers to post a draft only when its accounting period is open and it has at least two balanced lines with a positive debit total. The journal and period rows are locked during the posting check; posting identity and timestamp are recorded. Posting has not been deployed or browser-tested. Multi-organisation accounts fail closed pending explicit organisation selection.


## Journal posting interface
- The accounting workspace now lists draft journals and provides posting controls for authorized finance users.
- Posting calls the protected `POST /api/post-journal` endpoint, which locks the journal and accounting period and verifies that the period is open and the journal is balanced before posting.
- Multi-workspace accounts now require an explicit active-workspace selection; the UI persists the selected ID and protected APIs enforce membership and tenant scope on each request.
- Bank statement import, matching/reconciliation, trial balance and period closing remain to be implemented.


## Build verification (1 January 2027)
- The current development-branch frontend completed its production build in an isolated Node 22 build sandbox.
- This confirms frontend compilation and bundling only; authenticated browser workflows, API runtime behaviour and provider integrations still require separate verification.
- The latest source is committed on `development`. A fresh Vercel preview deployment remains subject to the team's daily deployment quota; no new deployment is claimed here.


## Trial balance report
- `GET /api/trial-balance?period_id=...` returns active accounts and debit/credit totals from posted journal entries in the selected organisation and accounting period. Draft and reversed entries are excluded.
- The workspace provides a period selector and a trial-balance table with debit, credit and difference totals.
- The report SQL passed a non-executing PostgreSQL EXPLAIN check. This validates query planning only; it does not replace financial reconciliation or accountant review.
- Bank statement import/matching, receivables/payables, period close controls, audit review and full financial-report suite remain outstanding. The latest revision still needs a fresh frontend build and authenticated browser verification.


## Latest development build verification (1 January 2027)
- The trial-balance update passed `npm install --no-audit --no-fund` and `npm run build` in a Node 22 sandbox. This confirms frontend production bundling; financial reconciliation and authenticated report testing remain outstanding.


## Organisation access and build verification (1 January 2027)
- Journal creation now rejects users with multiple organisation memberships rather than silently selecting the first organisation.
- The Accounting API is included in a TypeScript `tsc --noEmit` check before the Vite production build.
- The latest development branch passed the combined TypeScript API check and Vite production build in a Node 22 sandbox. Authenticated journal creation/posting and financial report reconciliation still require end-to-end testing.


## Final workspace and infrastructure verification — 2 January 2027

- Multi-workspace accounts now require an explicit active-workspace choice when more than one membership exists. The choice is persisted in browser storage, changing it updates the active selection, and protected interface requests send the selected workspace ID.
- Every protected API route is covered by the workspace-security test: bearer-token verification, selected-workspace header, membership validation, tenant-scoped lookup, and fail-closed handling unless exactly one membership matches.
- The development security/build workflow passed after the explicit selector change: security tests, production build, and runtime smoke test.
- The production Neon branch has its product migration applied and the public application tables verified. Production Neon Auth is provisioned, localhost origins are disabled, and the production Vercel origin is trusted.
- Production-only database and Neon Auth environment variables are saved in the matching Vercel project. This does not mean a new production deployment has occurred.
- Fresh Vercel deployments are currently blocked by the team's daily deployment API quota. The tested code remains on the `development` branch; production `main` has not been replaced.
