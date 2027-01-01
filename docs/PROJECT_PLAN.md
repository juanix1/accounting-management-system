# Accounting Management System — Project Plan

## Goal
A standalone accounting system for small and growing businesses, built around reliable double-entry records and financial reporting.

## Users
Business owners, bookkeepers, accountants, and finance managers.

## MVP
- Secure sign-in, organisation setup, and finance roles.
- Chart of accounts and accounting periods.
- Double-entry journals with balanced debit/credit validation.
- Customers, suppliers, invoices, bills, receipts, and payments.
- Expense capture and categorisation.
- Receivables/payables ageing.
- Bank statement import and reconciliation.
- Trial balance, profit and loss, balance sheet, and general ledger.
- Audit trail and period-close controls.

## Later
Tax/VAT workflows, payroll integration, fixed assets, budgets, multi-currency, bank feeds, and accountant collaboration.

## Milestones
1. Confirm accounting policies, local tax scope, and accountant review.
2. Design ledger, posting rules, periods, and audit model.
3. Authentication, chart of accounts, and journal engine.
4. Invoices, bills, receipts, expenses, and posting.
5. Reconciliation, statements, reports, and period close.
6. Reconciliation tests, accountant validation, pilot, and release.

## Acceptance
Every posted transaction balances, source documents reconcile to ledger entries, reports agree with the ledger, and posted records cannot be silently altered.

## Risks
Accounting correctness is critical. Validate Kenyan tax/reporting requirements with a qualified accountant. Use decimal-safe money handling, immutable posting/reversal controls, and comprehensive tests.
