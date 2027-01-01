# Development database inventory

**Environment:** Neon development branch `accounting-management-system-dev`  
**Database:** `neondb`  
**Status:** Existing schema inspected; no schema changes made during this inventory.

## Existing application tables

- `accounting_periods`
- `accounts`
- `audit_events`
- `invoices`
- `journal_entries`
- `journal_lines`
- `memberships`
- `organisations`
- `parties`

## Membership roles observed

`owner`, `accountant`, `bookkeeper`, `approver`, `viewer`.

## Verified journal model details

- Journal entries are organisation-scoped and reference an accounting period.
- Entry numbers are unique within an organisation.
- Observed statuses: `draft`, `posted`, `reversed`.
- Entries include date, description, source metadata, and optional posting identity/time.

## Baseline notes

- Double-entry balance enforcement, period locks, posting permissions, reversals, reconciliation, and financial report calculations must be implemented and tested before treating books as production-ready.
- Managed Auth tables live in `neon_auth`; do not manually alter them.
- This is an observed baseline, not a migration. Make future changes additive and versioned.
