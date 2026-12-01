-- =============================================================================
-- 003_clients_checklists.sql
-- Transit DZ — Clients, Contacts, Product Families, and Document Types
-- Prerequisites: 000_extensions_schemas.sql, 001_types_helpers.sql, 002_firms_people.sql
-- Safe to run more than once.
-- =============================================================================

-- 1. Clients
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  name text not null,
  legal_form text, -- SARL, EURL, SPA, SNC, sole proprietorship, other
  trade_register_no text,
  nif text,
  nis text,
  tax_article text,
  address text,
  city text,
  wilaya text,
  phone text,
  email text,
  bank_name text,
  notes text,
  archived_at timestamptz,
  search_text text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.clients is 'Importer clients of the brokerage firm';
alter table public.clients enable row level security;
grant select, insert, update on public.clients to authenticated;
grant all on public.clients to service_role;

-- Partial unique index for unarchived client NIF per firm
create unique index if not exists clients_firm_nif_unique
  on public.clients (firm_id, nif)
  where nif is not null and archived_at is null;

create index if not exists clients_firm_id_idx on public.clients(firm_id);
create index if not exists clients_firm_archived_idx on public.clients(firm_id, archived_at);
create index if not exists clients_search_text_idx on public.clients using gin(search_text extensions.gin_trgm_ops);

-- 2. Client Contacts
create table if not exists public.client_contacts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  firm_id uuid not null references public.firms(id) on delete cascade,
  full_name text not null,
  job_title text,
  phone text,
  email text,
  is_primary boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.client_contacts is 'Contact persons for a client organisation';
alter table public.client_contacts enable row level security;
grant select, insert, update, delete on public.client_contacts to authenticated;
grant all on public.client_contacts to service_role;

create index if not exists client_contacts_client_id_idx on public.client_contacts(client_id);
create index if not exists client_contacts_firm_id_idx on public.client_contacts(firm_id);

-- 3. Product Families
create table if not exists public.product_families (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  name text not null,
  description text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (firm_id, name)
);

comment on table public.product_families is 'Product families grouping goods with identical document requirements';
alter table public.product_families enable row level security;
grant select, insert, update, delete on public.product_families to authenticated;
grant all on public.product_families to service_role;

create index if not exists product_families_firm_id_idx on public.product_families(firm_id);

-- 4. Document Types
create table if not exists public.document_types (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  name text not null,
  scope public.document_scope not null default 'file',
  sort integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (firm_id, name)
);

comment on table public.document_types is 'Types of documents required for customs clearance at file or client scope';
alter table public.document_types enable row level security;
grant select, insert, update, delete on public.document_types to authenticated;
grant all on public.document_types to service_role;

create index if not exists document_types_firm_id_sort_idx on public.document_types(firm_id, sort);

-- 5. Product Family Documents (Matrix)
create table if not exists public.product_family_documents (
  product_family_id uuid not null references public.product_families(id) on delete cascade,
  document_type_id uuid not null references public.document_types(id) on delete cascade,
  required boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (product_family_id, document_type_id)
);

comment on table public.product_family_documents is 'Checklist template mapping document requirements to product families';
alter table public.product_family_documents enable row level security;
grant select, insert, update, delete on public.product_family_documents to authenticated;
grant all on public.product_family_documents to service_role;

create index if not exists product_family_docs_type_id_idx on public.product_family_documents(document_type_id);
