# Accounting Management — Technical Architecture

## Architecture decision
Standalone React + TypeScript application with Neon-hosted PostgreSQL and server-side API routes/functions for controlled financial posting. Deploy independently on Vercel. Neon provides the PostgreSQL database; authentication and application APIs are separate components.

## Platform boundaries
- Database: one dedicated Neon project/database for Accounting Management; use pooled connections for serverless workloads.
- Backend: server-side transactional posting operations with strict validation and least-privilege database roles.
- Authentication: provider and session strategy remain an explicit implementation decision; finance permissions are checked server-side.
- Hosting/source: dedicated Vercel project and this GitHub repository.

## Application modules
Organisation and finance roles; chart of accounts; journals and posting; customers and suppliers; invoices and bills; receipts and payments; expenses; bank reconciliation; financial statements; audit and period close.

## Core data domains
Organisations, memberships/roles, accounting_periods, accounts, journal_entries, journal_lines, customers, suppliers, invoices, invoice_lines, bills, bill_lines, payments, payment_allocations, bank_accounts, bank_statement_lines, reconciliations, and audit_events.

## Key rules
- Every posted journal balances: total debits equal total credits.
- Posted entries are immutable; corrections use linked reversals and replacement entries.
- Posting is transactional and server-controlled; clients cannot directly alter posted ledger rows.
- Use exact numeric money values and explicit currency/rounding rules.
- Closed periods reject ordinary posting; reopening requires elevated permission and audit.
- Reports derive from posted ledger data, not independent mutable totals.
- Validate Kenyan tax and statutory reporting requirements with a qualified accountant before claiming compliance.
- Keep database credentials server-side and restrict database roles to the minimum required privileges.

## Integrations
CSV bank-statement import first. M-Pesa/bank feeds and tax integrations only after specifications and provider access are confirmed.

## Quality gates
Test balancing, duplicate posting, reversal, period close, reconciliation, report-to-ledger agreement, decimal precision, and permission boundaries. Accountant review is a release gate.
