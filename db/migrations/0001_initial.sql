-- Initial domain schema. Applied only to the isolated development branch.
CREATE TABLE organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(trim(name)) > 0),
  slug text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE organization_members (
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  role text NOT NULL CHECK (role IN ('owner','admin','manager','staff','viewer')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('invited','active','suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id,user_id)
);
CREATE TABLE audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  actor_user_id text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_events_org_created_idx ON audit_events(organization_id,created_at DESC);

CREATE TABLE fiscal_periods (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), name text NOT NULL, starts_on date NOT NULL, ends_on date NOT NULL, status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','closed')), CHECK(ends_on>=starts_on), UNIQUE(organization_id,name));
CREATE TABLE ledger_accounts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), code text NOT NULL, name text NOT NULL, account_type text NOT NULL CHECK(account_type IN ('asset','liability','equity','income','expense')), parent_id uuid REFERENCES ledger_accounts(id), active boolean NOT NULL DEFAULT true, UNIQUE(organization_id,code));
CREATE TABLE journal_entries (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), period_id uuid NOT NULL REFERENCES fiscal_periods(id), entry_number text NOT NULL, description text NOT NULL, entry_date date NOT NULL, status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','posted','reversed')), posted_by text, posted_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(organization_id,entry_number));
CREATE TABLE journal_lines (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), journal_entry_id uuid NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE, account_id uuid NOT NULL REFERENCES ledger_accounts(id), description text, debit numeric(14,2) NOT NULL DEFAULT 0 CHECK(debit>=0), credit numeric(14,2) NOT NULL DEFAULT 0 CHECK(credit>=0), CHECK((debit=0) <> (credit=0)));
CREATE INDEX journal_lines_account_idx ON journal_lines(account_id);
CREATE TABLE accounting_parties (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), party_type text NOT NULL CHECK(party_type IN ('customer','supplier','employee','other')), name text NOT NULL, tax_number text, email text);
CREATE TABLE financial_documents (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), party_id uuid REFERENCES accounting_parties(id), document_type text NOT NULL CHECK(document_type IN ('sales_invoice','supplier_bill','credit_note')), document_number text NOT NULL, issue_date date NOT NULL, due_date date, total numeric(14,2) NOT NULL CHECK(total>=0), status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','issued','part_paid','paid','void')), UNIQUE(organization_id,document_type,document_number));
CREATE TABLE financial_payments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), document_id uuid REFERENCES financial_documents(id), amount numeric(14,2) NOT NULL CHECK(amount>0), method text NOT NULL, reference text, paid_at timestamptz NOT NULL DEFAULT now());
