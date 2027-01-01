# Accounting Management System — Project Plan

## Product goal
A business accounting system for recording transactions and producing trustworthy financial reports.

## Target customers
SMEs, bookkeepers, accountants and business administrators.

## MVP scope
- Organisation setup and chart of accounts
- Double-entry journal entries with balanced posting
- Customers, suppliers and contact balances
- Sales invoices, bills, receipts and expenses
- Accounts receivable and payable
- Bank/cash accounts and reconciliation workflow
- Trial balance, profit and loss, balance sheet and audit trail

## Key design requirements
Balanced immutable posted entries, controlled period closing, traceable corrections, decimal-safe monetary calculations and clear separation between drafts and posted transactions.

## Later releases
- Tax configuration and supported statutory reports
- Fixed assets, budgets and cash-flow reporting
- Bank feeds and integrations

## Milestones
1. Validate accounting workflows and jurisdictional requirements
2. Design ledger, posting rules and financial data model
3. Build foundation, chart of accounts and journal engine
4. Implement invoices, expenses, reconciliation and reports
5. Validate accounting cases and prepare launch

## Decisions to validate
Initial jurisdiction/currency, tax treatment, fiscal periods, invoice requirements and accountant review process. Do not claim statutory compliance until verified.

## Independence
Own repository, brand, database, deployment and commercial offering. No runtime dependency on the other products.
