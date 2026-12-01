-- Transit DZ - Bundled SQL Migration File
-- Generated on: 2026-12-01T10:46:10.714Z
-- Run in numeric order in Supabase SQL editor

-- ==========================================
-- File: 000_extensions_schemas.sql
-- ==========================================

-- =============================================================================
-- 000_extensions_schemas.sql
-- Transit DZ — Extensions and Schemas Setup
-- Prerequisites: None.
-- Safe to run more than once.
-- =============================================================================

-- Extensions schema
create schema if not exists extensions;

-- PostgreSQL Trigram extension for text matching
create extension if not exists pg_trgm with schema extensions;

-- Unaccent extension for accent-insensitive search
create extension if not exists unaccent with schema extensions;

-- Private schema for internal security-definer helper functions
create schema if not exists private;

-- Schema usage grants
grant usage on schema public to authenticated, anon;
grant usage on schema private to authenticated;
grant usage on schema extensions to authenticated, anon;

-- ==========================================
-- File: 001_types_helpers.sql
-- ==========================================

-- =============================================================================
-- 001_types_helpers.sql
-- Transit DZ — Enums and Foundation Helper Functions
-- Prerequisites: 000_extensions_schemas.sql
-- Safe to run more than once.
-- =============================================================================

-- Enums (ordered as defined in section 8)

do $$ begin
  create type public.stage_key as enum (
    'pre_domiciliation',
    'shipment',
    'arrival',
    'delivery_order',
    'declaration',
    'inspection',
    'duties',
    'release',
    'delivery_invoicing'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.file_status as enum (
    'open',
    'closed',
    'cancelled'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.declaration_status as enum (
    'not_started',
    'in_preparation',
    'ready_to_lodge',
    'lodged'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.customs_channel as enum (
    'green',
    'orange',
    'red'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.document_status as enum (
    'pending',
    'verified',
    'rejected'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.document_scope as enum (
    'file',
    'client'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.authorisation_status as enum (
    'to_request',
    'requested',
    'obtained',
    'refused'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.membership_status as enum (
    'active',
    'deactivated'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.invitation_status as enum (
    'pending',
    'accepted',
    'revoked'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.delegate_kind as enum (
    'licence_holder',
    'delegate'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.delegate_task as enum (
    'sign_declarations',
    'present_goods',
    'other_formalities'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.notification_type as enum (
    'file_assigned',
    'document_rejected',
    'invitation_accepted',
    'roles_changed'
  );
exception when duplicate_object then null;
end $$;

-- Foundation Helper Functions

-- Returns current date in Africa/Algiers timezone
create or replace function private.today_dz()
returns date
language sql
stable
as $$
  select (now() at time zone 'Africa/Algiers')::date;
$$;

-- Normalises text: lower-case and unaccented, immutable for index expressions
create or replace function private.norm(p_text text)
returns text
language sql
immutable
as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(p_text, '')));
$$;

-- Trigger function to automatically maintain updated_at timestamps
create or replace function private.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Grants
grant execute on function private.today_dz() to authenticated;
grant execute on function private.norm(text) to authenticated, anon;
grant execute on function private.set_updated_at() to authenticated;

-- ==========================================
-- File: 002_firms_people.sql
-- ==========================================

-- =============================================================================
-- 002_firms_people.sql
-- Transit DZ — Core Tenant and People Entities
-- Prerequisites: 000_extensions_schemas.sql, 001_types_helpers.sql
-- Safe to run more than once.
-- =============================================================================

-- 1. Firms (Tenants)
create table if not exists public.firms (
  id uuid primary key default gen_random_uuid(),
  name text not null check (trim(name) <> ''),
  address text,
  city text,
  phone text,
  email text,
  licence_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.firms is 'Customs brokerage firms (tenants)';
alter table public.firms enable row level security;
grant select on public.firms to authenticated;
grant update (name, address, city, phone, email, licence_reference) on public.firms to authenticated;
grant all on public.firms to service_role;

-- 2. Profiles (User identities mirroring auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (trim(full_name) <> ''),
  email text not null,
  phone text,
  locale text not null default 'fr' check (locale in ('fr', 'ar')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.profiles is 'User profiles mirroring auth.users';
alter table public.profiles enable row level security;
grant select on public.profiles to authenticated;
grant update (full_name, phone, locale) on public.profiles to authenticated;
grant all on public.profiles to service_role;

-- 3. Roles
create table if not exists public.roles (
  key text primary key,
  sort integer not null,
  created_at timestamptz not null default now()
);
comment on table public.roles is 'Standard brokerage roles';
alter table public.roles enable row level security;
grant select on public.roles to authenticated;
grant all on public.roles to service_role;

-- 4. Permissions
create table if not exists public.permissions (
  key text primary key,
  description text not null,
  created_at timestamptz not null default now()
);
comment on table public.permissions is 'Granular access control permissions';
alter table public.permissions enable row level security;
grant select on public.permissions to authenticated;
grant all on public.permissions to service_role;

-- 5. Role Permissions Matrix
create table if not exists public.role_permissions (
  role_key text not null references public.roles(key) on delete cascade,
  permission_key text not null references public.permissions(key) on delete cascade,
  primary key (role_key, permission_key)
);
comment on table public.role_permissions is 'Mapping of roles to permissions';
alter table public.role_permissions enable row level security;
grant select on public.role_permissions to authenticated;
grant all on public.role_permissions to service_role;

-- 6. Memberships (Tenant membership)
create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  status public.membership_status not null default 'active',
  joined_at timestamptz not null default now(),
  deactivated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (firm_id, id)
);
comment on table public.memberships is 'Firm tenant memberships for users';
alter table public.memberships enable row level security;
grant select on public.memberships to authenticated;
grant all on public.memberships to service_role;

create index if not exists memberships_firm_id_idx on public.memberships(firm_id);
create index if not exists memberships_user_id_idx on public.memberships(user_id);

-- 7. Member Roles
create table if not exists public.member_roles (
  firm_id uuid not null,
  membership_id uuid not null,
  role_key text not null references public.roles(key) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (membership_id, role_key),
  foreign key (firm_id, membership_id) references public.memberships(firm_id, id) on delete cascade
);
comment on table public.member_roles is 'Roles assigned to members';
alter table public.member_roles enable row level security;
grant select on public.member_roles to authenticated;
grant all on public.member_roles to service_role;

create index if not exists member_roles_firm_id_idx on public.member_roles(firm_id);

-- 8. Delegates (Official signing authority under Decree 10-288)
create table if not exists public.delegates (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  membership_id uuid not null,
  kind public.delegate_kind not null,
  tasks public.delegate_task[] not null default '{}',
  customs_reference text not null check (trim(customs_reference) <> ''),
  declared_on date not null,
  cancelled_on date,
  customs_notified_on date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (firm_id, id),
  foreign key (firm_id, membership_id) references public.memberships(firm_id, id) on delete cascade
);
comment on table public.delegates is 'Official customs delegates under Decree 10-288';
alter table public.delegates enable row level security;
grant select on public.delegates to authenticated;
grant all on public.delegates to service_role;

create index if not exists delegates_firm_id_idx on public.delegates(firm_id);
create index if not exists delegates_membership_id_idx on public.delegates(membership_id);
create unique index if not exists delegates_membership_active_idx on public.delegates(membership_id) where (cancelled_on is null);

-- 9. Invitations
create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  email text,
  role_keys text[] not null check (cardinality(role_keys) > 0),
  token_hash text not null unique,
  status public.invitation_status not null default 'pending',
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_by uuid references public.profiles(id),
  accepted_by uuid references public.profiles(id),
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (firm_id, id)
);
comment on table public.invitations is 'Tenant membership invitations';
alter table public.invitations enable row level security;
grant select on public.invitations to authenticated;
grant all on public.invitations to service_role;

create index if not exists invitations_firm_id_idx on public.invitations(firm_id);
create index if not exists invitations_token_hash_idx on public.invitations(token_hash);

-- ==========================================
-- File: 003_clients_checklists.sql
-- ==========================================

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

-- ==========================================
-- File: 004_files.sql
-- ==========================================

-- =============================================================================
-- 004_files.sql
-- Transit DZ — Shipping Files, Containers, Stage History, Notes, and Sequence Counters
-- Prerequisites: 000_extensions_schemas.sql, 001_types_helpers.sql, 002_firms_people.sql, 003_clients_checklists.sql
-- Safe to run more than once.
-- =============================================================================

-- 1. shipping_files
create table if not exists public.shipping_files (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms (id),
  number text not null,
  client_id uuid not null references public.clients (id),
  product_family_id uuid not null references public.product_families (id),
  goods_description text not null,
  client_reference text,
  assigned_to uuid references auth.users (id),
  created_by uuid references auth.users (id),

  -- State
  status public.file_status not null default 'open',
  stage public.stage_key not null default 'pre_domiciliation',
  closed_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text,

  -- Shipment
  bill_of_lading_no text,
  shipping_line text,
  vessel_name text,
  loading_port text,
  discharge_port text,
  origin_country text,
  incoterm text,
  expected_arrival_on date,
  arrived_on date,

  -- Bank & Invoice
  domiciliation_ref text,
  domiciliation_bank text,
  invoice_no text,
  invoice_amount numeric(18,2),
  invoice_currency text,

  -- Delivery Order (BAD)
  delivery_order_no text,
  delivery_order_received_on date,

  -- Detailed Declaration
  declaration_status public.declaration_status not null default 'not_started',
  declaration_no text,
  declaration_lodged_on date,
  declaration_lodged_by uuid references auth.users (id),
  declaration_notes text,

  -- Customs & Release
  customs_channel public.customs_channel,
  channel_recorded_on date,
  inspection_on date,
  duties_settled_on date,
  released_on date,
  removed_on date,
  delivered_on date,

  -- Search & Timestamps
  search_text text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint shipping_files_firm_number_key unique (firm_id, number)
);

comment on table public.shipping_files is 'Central shipping file entity representing a single import clearance';

alter table public.shipping_files enable row level security;

-- Grant select on all columns, and update ONLY on unguarded columns
grant select on public.shipping_files to authenticated;
grant update (
  goods_description,
  client_reference,
  bill_of_lading_no,
  shipping_line,
  vessel_name,
  loading_port,
  discharge_port,
  origin_country,
  incoterm,
  expected_arrival_on,
  arrived_on,
  domiciliation_ref,
  domiciliation_bank,
  invoice_no,
  invoice_amount,
  invoice_currency,
  declaration_notes,
  inspection_on,
  duties_settled_on,
  released_on,
  removed_on,
  delivered_on,
  product_family_id,
  updated_at
) on public.shipping_files to authenticated;

grant all on public.shipping_files to service_role;

-- 2. file_containers
create table if not exists public.file_containers (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms (id),
  file_id uuid not null references public.shipping_files (id) on delete cascade,
  container_no text not null,
  container_type text,
  seal_no text,
  weight_kg numeric(12,2),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint file_containers_file_container_key unique (file_id, container_no)
);

comment on table public.file_containers is 'Shipping containers attached to a clearance file';

alter table public.file_containers enable row level security;
grant select, insert, update, delete on public.file_containers to authenticated;
grant all on public.file_containers to service_role;

-- 3. file_stage_history
create table if not exists public.file_stage_history (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms (id),
  file_id uuid not null references public.shipping_files (id) on delete cascade,
  from_stage public.stage_key,
  to_stage public.stage_key not null,
  changed_by uuid references auth.users (id),
  changed_at timestamptz not null default now(),
  note text
);

comment on table public.file_stage_history is 'Audit history of file stage progression, written only by database functions';

alter table public.file_stage_history enable row level security;
grant select on public.file_stage_history to authenticated;
grant all on public.file_stage_history to service_role;

-- 4. file_notes
create table if not exists public.file_notes (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms (id),
  file_id uuid not null references public.shipping_files (id) on delete cascade,
  body text not null,
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);

comment on table public.file_notes is 'Append-only chronological notes thread on a file';

alter table public.file_notes enable row level security;
grant select, insert on public.file_notes to authenticated;
grant all on public.file_notes to service_role;

-- 5. file_counters
create table if not exists public.file_counters (
  firm_id uuid not null references public.firms (id),
  year integer not null,
  last_number integer not null default 0,
  primary key (firm_id, year)
);

comment on table public.file_counters is 'Per-firm per-year sequence counter for atomic file number generation';

alter table public.file_counters enable row level security;
grant all on public.file_counters to service_role;

-- Indexes
create index if not exists shipping_files_firm_status_idx on public.shipping_files (firm_id, status);
create index if not exists shipping_files_firm_stage_idx on public.shipping_files (firm_id, stage);
create index if not exists shipping_files_firm_assigned_to_idx on public.shipping_files (firm_id, assigned_to);
create index if not exists shipping_files_firm_client_id_idx on public.shipping_files (firm_id, client_id);
create index if not exists shipping_files_search_text_idx on public.shipping_files using gin (search_text extensions.gin_trgm_ops);

create index if not exists file_containers_file_id_idx on public.file_containers (file_id);
create index if not exists file_stage_history_file_id_idx on public.file_stage_history (file_id, changed_at desc);
create index if not exists file_notes_file_id_idx on public.file_notes (file_id, created_at desc);

-- ==========================================
-- File: 005_documents_authorisations.sql
-- ==========================================

-- =============================================================================
-- 005_documents_authorisations.sql
-- Transit DZ — Documents, Document Versions, and Authorisations
-- Prerequisites: 000-004.sql
-- Safe to run more than once.
-- =============================================================================

-- 1. documents
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms (id),
  client_id uuid not null references public.clients (id),
  file_id uuid references public.shipping_files (id) on delete set null,
  document_type_id uuid not null references public.document_types (id),
  title text,
  current_version_id uuid,
  deleted_at timestamptz,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.documents is 'Logical document entity attached to a file or client';

alter table public.documents enable row level security;
grant select on public.documents to authenticated;
grant all on public.documents to service_role;

-- 2. document_versions
create table if not exists public.document_versions (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms (id),
  document_id uuid not null references public.documents (id) on delete cascade,
  version_no integer not null default 1,
  storage_path text not null unique,
  original_name text not null,
  mime_type text not null,
  size_bytes bigint not null,
  status public.document_status not null default 'pending',
  verified_by uuid references auth.users (id),
  verified_at timestamptz,
  rejected_reason text,
  uploaded_by uuid not null references auth.users (id),
  uploaded_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint document_versions_doc_version_key unique (document_id, version_no)
);

comment on table public.document_versions is 'Immutable versioned file uploads belonging to a document';

alter table public.document_versions enable row level security;
grant select on public.document_versions to authenticated;
grant all on public.document_versions to service_role;

-- Add foreign key constraint from documents to document_versions if not exists
do $$
begin
  if not exists (
    select 1 from information_schema.table_constraints
    where constraint_name = 'documents_current_version_fkey'
      and table_name = 'documents'
  ) then
    alter table public.documents
      add constraint documents_current_version_fkey
      foreign key (current_version_id) references public.document_versions (id) on delete set null;
  end if;
end $$;

-- 3. authorisations
create table if not exists public.authorisations (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms (id),
  client_id uuid not null references public.clients (id),
  file_id uuid references public.shipping_files (id) on delete set null,
  kind text not null,
  issuing_body text,
  reference text,
  status public.authorisation_status not null default 'to_request',
  requested_on date,
  obtained_on date,
  expires_on date,
  single_window_entered_on date,
  document_id uuid references public.documents (id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.authorisations is 'Ministry authorisations and certificates required for goods clearance';

alter table public.authorisations enable row level security;
grant select, insert, update, delete on public.authorisations to authenticated;
grant all on public.authorisations to service_role;

-- Indexes
create index if not exists documents_firm_file_idx on public.documents (firm_id, file_id) where deleted_at is null;
create index if not exists documents_firm_client_idx on public.documents (firm_id, client_id) where deleted_at is null;
create index if not exists documents_document_type_idx on public.documents (document_type_id);

create index if not exists document_versions_document_id_idx on public.document_versions (document_id);
create index if not exists document_versions_status_idx on public.document_versions (status);
create index if not exists document_versions_uploaded_at_idx on public.document_versions (uploaded_at);

create index if not exists authorisations_firm_file_idx on public.authorisations (firm_id, file_id);
create index if not exists authorisations_firm_client_idx on public.authorisations (firm_id, client_id);
create index if not exists authorisations_status_idx on public.authorisations (status);
create index if not exists authorisations_expires_on_idx on public.authorisations (expires_on);

-- ==========================================
-- File: 006_rules_notifications_audit.sql
-- ==========================================

-- =============================================================================
-- 006_rules_notifications_audit.sql
-- Transit DZ — Business Rules, Notifications, and Audit Trail
-- Prerequisites: 000_extensions_schemas.sql, 001_types_helpers.sql, 002_firms_people.sql
-- Safe to run more than once.
-- =============================================================================

-- 1. Business Rules
create table if not exists public.business_rules (
  id uuid unique default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  key text not null,
  value jsonb not null,
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (firm_id, key)
);
comment on table public.business_rules is 'Tenant-configurable business rules and limits';
alter table public.business_rules enable row level security;
grant select on public.business_rules to authenticated;
grant update (value) on public.business_rules to authenticated;
grant all on public.business_rules to service_role;

create index if not exists business_rules_firm_id_idx on public.business_rules(firm_id);

-- 2. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  type public.notification_type not null,
  file_id uuid, -- Reference to shipping_files without FK constraint until M3
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  unique (firm_id, id)
);
comment on table public.notifications is 'User notifications and alerts';
alter table public.notifications enable row level security;
grant select on public.notifications to authenticated;
grant all on public.notifications to service_role;

create index if not exists notifications_user_id_idx on public.notifications(user_id, read_at);
create index if not exists notifications_firm_id_idx on public.notifications(firm_id);

-- 3. Audit Log (Append-only immutable audit trail)
create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  firm_id uuid not null references public.firms(id) on delete cascade,
  actor_id uuid, -- Nullable and plain UUID without FK to preserve history
  action text not null,
  entity_type text not null,
  entity_id uuid,
  file_id uuid,
  changes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
comment on table public.audit_log is 'Append-only immutable audit trail';
alter table public.audit_log enable row level security;
grant select on public.audit_log to authenticated;
grant all on public.audit_log to service_role;

create index if not exists audit_log_firm_id_idx on public.audit_log(firm_id, created_at desc);
create index if not exists audit_log_file_id_idx on public.audit_log(file_id) where file_id is not null;

-- ==========================================
-- File: 007_seed_reference.sql
-- ==========================================

-- =============================================================================
-- 007_seed_reference.sql
-- Transit DZ — Seed Reference Roles, Permissions, and Matrix
-- Prerequisites: 000_extensions_schemas.sql, 001_types_helpers.sql, 002_firms_people.sql
-- Safe to run more than once.
-- =============================================================================

-- Seed Roles
insert into public.roles (key, sort) values
  ('owner', 1),
  ('chef_declarant', 2),
  ('declarant', 3),
  ('documentation_clerk', 4),
  ('port_agent', 5),
  ('accountant', 6)
on conflict (key) do update set sort = excluded.sort;

-- Seed Permissions (28 permissions)
insert into public.permissions (key, description) values
  ('firm.manage', 'Edit the firm details'),
  ('members.read', 'See the team list'),
  ('members.invite', 'Create and revoke invitations'),
  ('members.manage_roles', 'Change a member roles'),
  ('members.deactivate', 'Deactivate and reactivate members'),
  ('delegates.read', 'See the signing-authority register'),
  ('delegates.manage', 'Add, edit and cancel delegate records'),
  ('clients.read', 'See clients and their contacts'),
  ('clients.write', 'Create and edit clients and contacts'),
  ('clients.archive', 'Archive and restore clients'),
  ('files.read_all', 'See every file of the firm'),
  ('files.create', 'Create files'),
  ('files.update', 'Edit file details, containers and notes; record delivery order'),
  ('files.assign', 'Assign and reassign files'),
  ('files.change_stage', 'Move a file between stages; record customs channel'),
  ('files.close', 'Close a file'),
  ('files.cancel', 'Cancel a file'),
  ('documents.read', 'See and download documents'),
  ('documents.upload', 'Upload documents and new versions'),
  ('documents.verify', 'Verify or reject documents'),
  ('documents.delete', 'Delete documents'),
  ('authorisations.read', 'See ministry authorisations'),
  ('authorisations.write', 'Create and edit authorisations'),
  ('declarations.prepare', 'Prepare declaration data and mark it ready to lodge'),
  ('declarations.sign', 'Mark a declaration as lodged, subject to signing rules'),
  ('checklists.manage', 'Edit product families and required documents'),
  ('rules.manage', 'Edit business rules'),
  ('audit.read', 'Read the audit log')
on conflict (key) do update set description = excluded.description;

-- Seed Role Permissions Matrix (85 mappings)
insert into public.role_permissions (role_key, permission_key) values
  -- Owner: all 28 permissions
  ('owner', 'firm.manage'),
  ('owner', 'members.read'),
  ('owner', 'members.invite'),
  ('owner', 'members.manage_roles'),
  ('owner', 'members.deactivate'),
  ('owner', 'delegates.read'),
  ('owner', 'delegates.manage'),
  ('owner', 'clients.read'),
  ('owner', 'clients.write'),
  ('owner', 'clients.archive'),
  ('owner', 'files.read_all'),
  ('owner', 'files.create'),
  ('owner', 'files.update'),
  ('owner', 'files.assign'),
  ('owner', 'files.change_stage'),
  ('owner', 'files.close'),
  ('owner', 'files.cancel'),
  ('owner', 'documents.read'),
  ('owner', 'documents.upload'),
  ('owner', 'documents.verify'),
  ('owner', 'documents.delete'),
  ('owner', 'authorisations.read'),
  ('owner', 'authorisations.write'),
  ('owner', 'declarations.prepare'),
  ('owner', 'declarations.sign'),
  ('owner', 'checklists.manage'),
  ('owner', 'rules.manage'),
  ('owner', 'audit.read'),

  -- Chef Déclarant: 21 permissions
  ('chef_declarant', 'members.read'),
  ('chef_declarant', 'delegates.read'),
  ('chef_declarant', 'clients.read'),
  ('chef_declarant', 'clients.write'),
  ('chef_declarant', 'clients.archive'),
  ('chef_declarant', 'files.read_all'),
  ('chef_declarant', 'files.create'),
  ('chef_declarant', 'files.update'),
  ('chef_declarant', 'files.assign'),
  ('chef_declarant', 'files.change_stage'),
  ('chef_declarant', 'files.close'),
  ('chef_declarant', 'documents.read'),
  ('chef_declarant', 'documents.upload'),
  ('chef_declarant', 'documents.verify'),
  ('chef_declarant', 'documents.delete'),
  ('chef_declarant', 'authorisations.read'),
  ('chef_declarant', 'authorisations.write'),
  ('chef_declarant', 'declarations.prepare'),
  ('chef_declarant', 'declarations.sign'),
  ('chef_declarant', 'checklists.manage'),
  ('chef_declarant', 'audit.read'),

  -- Déclarant: 14 permissions
  ('declarant', 'members.read'),
  ('declarant', 'delegates.read'),
  ('declarant', 'clients.read'),
  ('declarant', 'clients.write'),
  ('declarant', 'files.create'),
  ('declarant', 'files.update'),
  ('declarant', 'files.change_stage'),
  ('declarant', 'documents.read'),
  ('declarant', 'documents.upload'),
  ('declarant', 'documents.verify'),
  ('declarant', 'authorisations.read'),
  ('declarant', 'authorisations.write'),
  ('declarant', 'declarations.prepare'),
  ('declarant', 'declarations.sign'),

  -- Documentation Clerk: 12 permissions
  ('documentation_clerk', 'members.read'),
  ('documentation_clerk', 'delegates.read'),
  ('documentation_clerk', 'clients.read'),
  ('documentation_clerk', 'clients.write'),
  ('documentation_clerk', 'files.read_all'),
  ('documentation_clerk', 'files.create'),
  ('documentation_clerk', 'files.update'),
  ('documentation_clerk', 'documents.read'),
  ('documentation_clerk', 'documents.upload'),
  ('documentation_clerk', 'documents.verify'),
  ('documentation_clerk', 'authorisations.read'),
  ('documentation_clerk', 'authorisations.write'),

  -- Port Agent: 6 permissions
  ('port_agent', 'members.read'),
  ('port_agent', 'delegates.read'),
  ('port_agent', 'clients.read'),
  ('port_agent', 'documents.read'),
  ('port_agent', 'documents.upload'),
  ('port_agent', 'authorisations.read'),

  -- Accountant: 4 permissions
  ('accountant', 'members.read'),
  ('accountant', 'delegates.read'),
  ('accountant', 'clients.read'),
  ('accountant', 'files.read_all')
on conflict (role_key, permission_key) do nothing;

-- ==========================================
-- File: 008_helpers.sql
-- ==========================================

-- =============================================================================
-- 008_helpers.sql
-- Transit DZ — Security Definer Helper Functions for RLS and Domain Rules
-- Prerequisites: 000_extensions_schemas.sql, 001_types_helpers.sql, 002_firms_people.sql, 006_rules_notifications_audit.sql, 007_seed_reference.sql
-- Safe to run more than once.
-- =============================================================================

-- Current active firm id for the authenticated caller
create or replace function private.current_firm_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.firm_id
  from public.memberships m
  where m.user_id = auth.uid()
    and m.status = 'active'
  limit 1;
$$;

-- Current active membership id for the authenticated caller
create or replace function private.current_membership_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.id
  from public.memberships m
  where m.user_id = auth.uid()
    and m.status = 'active'
  limit 1;
$$;

-- Check if authenticated caller holds a permission through active membership
create or replace function private.has_permission(p_permission_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    join public.member_roles mr on mr.membership_id = m.id
    join public.role_permissions rp on rp.role_key = mr.role_key
    where m.user_id = auth.uid()
      and m.status = 'active'
      and rp.permission_key = p_permission_key
  );
$$;

-- Check whether a specific member can sign declarations under Decree 10-288
create or replace function private.membership_can_sign(p_membership_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_is_active boolean;
  v_has_role_perm boolean;
  v_has_active_delegate boolean;
begin
  if p_membership_id is null then
    return false;
  end if;

  -- 1. Check if membership is active
  select (m.status = 'active') into v_is_active
  from public.memberships m
  where m.id = p_membership_id;

  if not coalesce(v_is_active, false) then
    return false;
  end if;

  -- 2. Check if member roles grant declarations.sign
  select exists (
    select 1
    from public.member_roles mr
    join public.role_permissions rp on rp.role_key = mr.role_key
    where mr.membership_id = p_membership_id
      and rp.permission_key = 'declarations.sign'
  ) into v_has_role_perm;

  if not coalesce(v_has_role_perm, false) then
    return false;
  end if;

  -- 3. Check if member has an active delegate record with sign_declarations task
  select exists (
    select 1
    from public.delegates d
    where d.membership_id = p_membership_id
      and d.cancelled_on is null
      and 'sign_declarations'::public.delegate_task = any(d.tasks)
  ) into v_has_active_delegate;

  return coalesce(v_has_active_delegate, false);
end;
$$;

-- Check whether the authenticated caller can sign declarations
create or replace function private.can_sign()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.membership_can_sign(private.current_membership_id()), false);
$$;

-- Check whether a given user shares a firm with the authenticated caller
create or replace function private.shares_firm(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    where m.user_id = p_user_id
      and m.firm_id = (select private.current_firm_id())
  );
$$;

-- File visibility rule (files.read_all OR assigned_to OR created_by)
create or replace function private.can_see_file(p_file_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.shipping_files sf
    where sf.id = p_file_id
      and sf.firm_id = (select private.current_firm_id())
      and (
        (select private.has_permission('files.read_all'))
        or sf.assigned_to = auth.uid()
        or sf.created_by = auth.uid()
      )
  );
$$;

-- Business rule default accessor
create or replace function private.rule_default(p_key text)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select case p_key
    when 'declaration_window_days' then '21'::jsonb
    when 'temporary_storage_days' then '21'::jsonb
    when 'removal_after_release_days' then '15'::jsonb
    when 'deadline_warning_days' then '3'::jsonb
    when 'authorisation_warning_days' then '15'::jsonb
    when 'delegate_notice_days' then '8'::jsonb
    when 'bad_required_before_declaration' then 'true'::jsonb
    when 'bad_required_from' then '"2026-09-21"'::jsonb
    when 'undeclared_may_prepare' then 'true'::jsonb
    when 'file_number_prefix' then '"DT"'::jsonb
    else null::jsonb
  end;
$$;

-- Business rule value accessor (returns firm-specific value or legal default)
create or replace function private.rule_value(p_key text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select br.value
      from public.business_rules br
      where br.firm_id = (select private.current_firm_id())
        and br.key = p_key
    ),
    private.rule_default(p_key)
  );
$$;

-- Helper to cast rule value to integer
create or replace function private.rule_int(p_key text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select (private.rule_value(p_key))::text::integer;
$$;

-- Helper to cast rule value to boolean
create or replace function private.rule_bool(p_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (private.rule_value(p_key))::text::boolean;
$$;

-- Helper to cast rule value to text
create or replace function private.rule_text(p_key text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select trim(both '"' from (private.rule_value(p_key))::text);
$$;

-- Helper to cast rule value to date
create or replace function private.rule_date(p_key text)
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select trim(both '"' from (private.rule_value(p_key))::text)::date;
$$;

-- Revoke default public execution and grant to authenticated
revoke execute on function private.current_firm_id() from public, anon;
grant execute on function private.current_firm_id() to authenticated;

revoke execute on function private.current_membership_id() from public, anon;
grant execute on function private.current_membership_id() to authenticated;

revoke execute on function private.has_permission(text) from public, anon;
grant execute on function private.has_permission(text) to authenticated;

revoke execute on function private.membership_can_sign(uuid) from public, anon;
grant execute on function private.membership_can_sign(uuid) to authenticated;

revoke execute on function private.can_sign() from public, anon;
grant execute on function private.can_sign() to authenticated;

revoke execute on function private.shares_firm(uuid) from public, anon;
grant execute on function private.shares_firm(uuid) to authenticated;

revoke execute on function private.can_see_file(uuid) from public, anon;
grant execute on function private.can_see_file(uuid) to authenticated;

revoke execute on function private.rule_default(text) from public, anon;
grant execute on function private.rule_default(text) to authenticated;

revoke execute on function private.rule_value(text) from public, anon;
grant execute on function private.rule_value(text) to authenticated;

revoke execute on function private.rule_int(text) from public, anon;
grant execute on function private.rule_int(text) to authenticated;

revoke execute on function private.rule_bool(text) from public, anon;
grant execute on function private.rule_bool(text) to authenticated;

revoke execute on function private.rule_text(text) from public, anon;
grant execute on function private.rule_text(text) to authenticated;

revoke execute on function private.rule_date(text) from public, anon;
grant execute on function private.rule_date(text) to authenticated;

-- ==========================================
-- File: 009_triggers.sql
-- ==========================================

-- =============================================================================
-- 009_triggers.sql
-- Transit DZ — Triggers for Timestamps, Validation, Audit Logging, and Auth Profiles
-- Prerequisites: 000-008.sql
-- Safe to run more than once.
-- =============================================================================

-- 1. Timestamp Triggers (updated_at)
drop trigger if exists set_updated_at_firms on public.firms;
create trigger set_updated_at_firms
  before update on public.firms
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_profiles on public.profiles;
create trigger set_updated_at_profiles
  before update on public.profiles
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_memberships on public.memberships;
create trigger set_updated_at_memberships
  before update on public.memberships
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_delegates on public.delegates;
create trigger set_updated_at_delegates
  before update on public.delegates
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_invitations on public.invitations;
create trigger set_updated_at_invitations
  before update on public.invitations
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_business_rules on public.business_rules;
create trigger set_updated_at_business_rules
  before update on public.business_rules
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_clients on public.clients;
create trigger set_updated_at_clients
  before update on public.clients
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_client_contacts on public.client_contacts;
create trigger set_updated_at_client_contacts
  before update on public.client_contacts
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_product_families on public.product_families;
create trigger set_updated_at_product_families
  before update on public.product_families
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_document_types on public.document_types;
create trigger set_updated_at_document_types
  before update on public.document_types
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_shipping_files on public.shipping_files;
create trigger set_updated_at_shipping_files
  before update on public.shipping_files
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_file_containers on public.file_containers;
create trigger set_updated_at_file_containers
  before update on public.file_containers
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_documents on public.documents;
create trigger set_updated_at_documents
  before update on public.documents
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_document_versions on public.document_versions;
create trigger set_updated_at_document_versions
  before update on public.document_versions
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_authorisations on public.authorisations;
create trigger set_updated_at_authorisations
  before update on public.authorisations
  for each row execute function private.set_updated_at();

-- 2. Business Rules Validation Trigger
create or replace function private.validate_business_rule()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_int integer;
  v_bool boolean;
  v_text text;
  v_date date;
begin
  -- Attribute actor
  new.updated_by = auth.uid();

  case new.key
    when 'declaration_window_days', 'temporary_storage_days', 'removal_after_release_days' then
      begin
        v_int := (new.value)::text::integer;
        if v_int < 1 or v_int > 365 then
          raise exception using errcode = 'P0001', message = 'invalid_rule_value';
        end if;
      exception when others then
        raise exception using errcode = 'P0001', message = 'invalid_rule_value';
      end;

    when 'deadline_warning_days' then
      begin
        v_int := (new.value)::text::integer;
        if v_int < 0 or v_int > 30 then
          raise exception using errcode = 'P0001', message = 'invalid_rule_value';
        end if;
      exception when others then
        raise exception using errcode = 'P0001', message = 'invalid_rule_value';
      end;

    when 'authorisation_warning_days' then
      begin
        v_int := (new.value)::text::integer;
        if v_int < 0 or v_int > 90 then
          raise exception using errcode = 'P0001', message = 'invalid_rule_value';
        end if;
      exception when others then
        raise exception using errcode = 'P0001', message = 'invalid_rule_value';
      end;

    when 'delegate_notice_days' then
      begin
        v_int := (new.value)::text::integer;
        if v_int < 1 or v_int > 60 then
          raise exception using errcode = 'P0001', message = 'invalid_rule_value';
        end if;
      exception when others then
        raise exception using errcode = 'P0001', message = 'invalid_rule_value';
      end;

    when 'bad_required_before_declaration', 'undeclared_may_prepare' then
      begin
        v_bool := (new.value)::text::boolean;
      exception when others then
        raise exception using errcode = 'P0001', message = 'invalid_rule_value';
      end;

    when 'bad_required_from' then
      begin
        v_text := trim(both '"' from (new.value)::text);
        v_date := v_text::date;
      exception when others then
        raise exception using errcode = 'P0001', message = 'invalid_rule_value';
      end;

    when 'file_number_prefix' then
      v_text := trim(both '"' from (new.value)::text);
      if v_text !~ '^[A-Z]{2,5}$' then
        raise exception using errcode = 'P0001', message = 'invalid_rule_value';
      end if;

    else
      raise exception using errcode = 'P0001', message = 'invalid_rule_key';
  end case;

  return new;
end;
$$;

drop trigger if exists validate_business_rule_trigger on public.business_rules;
create trigger validate_business_rule_trigger
  before insert or update on public.business_rules
  for each row execute function private.validate_business_rule();

-- 3. Audit Log Trigger Function
create or replace function private.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_entity_id uuid;
  v_file_id uuid := null;
  v_changes jsonb := '{}'::jsonb;
  v_old_json jsonb;
  v_new_json jsonb;
  v_key text;
begin
  if TG_OP = 'INSERT' then
    v_new_json := to_jsonb(new) - 'updated_at' - 'created_at' - 'search_text';
    v_firm_id := (v_new_json->>'firm_id')::uuid;
    if v_new_json ? 'id' then
      v_entity_id := (v_new_json->>'id')::uuid;
    elsif v_new_json ? 'membership_id' then
      v_entity_id := (v_new_json->>'membership_id')::uuid;
    end if;
    v_changes := jsonb_build_object('new', v_new_json);

  elsif TG_OP = 'DELETE' then
    v_old_json := to_jsonb(old) - 'updated_at' - 'created_at' - 'search_text';
    v_firm_id := (v_old_json->>'firm_id')::uuid;
    if v_old_json ? 'id' then
      v_entity_id := (v_old_json->>'id')::uuid;
    elsif v_old_json ? 'membership_id' then
      v_entity_id := (v_old_json->>'membership_id')::uuid;
    end if;
    v_changes := jsonb_build_object('old', v_old_json);

  elsif TG_OP = 'UPDATE' then
    v_old_json := to_jsonb(old) - 'updated_at' - 'created_at' - 'search_text';
    v_new_json := to_jsonb(new) - 'updated_at' - 'created_at' - 'search_text';
    v_firm_id := (v_new_json->>'firm_id')::uuid;
    if v_new_json ? 'id' then
      v_entity_id := (v_new_json->>'id')::uuid;
    elsif v_new_json ? 'membership_id' then
      v_entity_id := (v_new_json->>'membership_id')::uuid;
    end if;

    -- Compute field diff
    for v_key in select jsonb_object_keys(v_new_json) loop
      if (v_old_json->v_key) is distinct from (v_new_json->v_key) then
        v_changes := v_changes || jsonb_build_object(
          v_key,
          jsonb_build_object('old', v_old_json->v_key, 'new', v_new_json->v_key)
        );
      end if;
    end loop;

    -- Skip if no substantive changes
    if v_changes = '{}'::jsonb then
      return new;
    end if;
  end if;

  -- Determine file_id if applicable
  if TG_TABLE_NAME = 'shipping_files' then
    v_file_id := v_entity_id;
  elsif TG_OP = 'DELETE' then
    if v_old_json ? 'file_id' then
      v_file_id := (v_old_json->>'file_id')::uuid;
    end if;
  else
    if v_new_json ? 'file_id' then
      v_file_id := (v_new_json->>'file_id')::uuid;
    end if;
  end if;

  if v_firm_id is not null then
    insert into public.audit_log (
      firm_id,
      actor_id,
      action,
      entity_type,
      entity_id,
      file_id,
      changes
    ) values (
      v_firm_id,
      auth.uid(),
      TG_TABLE_NAME || '.' || lower(TG_OP),
      TG_TABLE_NAME,
      v_entity_id,
      v_file_id,
      v_changes
    );
  end if;

  if TG_OP = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

-- Attach audit triggers to M1 tables
drop trigger if exists audit_memberships on public.memberships;
create trigger audit_memberships
  after insert or update or delete on public.memberships
  for each row execute function private.audit_row();

drop trigger if exists audit_member_roles on public.member_roles;
create trigger audit_member_roles
  after insert or update or delete on public.member_roles
  for each row execute function private.audit_row();

drop trigger if exists audit_delegates on public.delegates;
create trigger audit_delegates
  after insert or update or delete on public.delegates
  for each row execute function private.audit_row();

drop trigger if exists audit_business_rules on public.business_rules;
create trigger audit_business_rules
  after insert or update or delete on public.business_rules
  for each row execute function private.audit_row();

drop trigger if exists audit_invitations on public.invitations;
create trigger audit_invitations
  after insert or update or delete on public.invitations
  for each row execute function private.audit_row();

drop trigger if exists audit_clients on public.clients;
create trigger audit_clients
  after insert or update or delete on public.clients
  for each row execute function private.audit_row();

drop trigger if exists audit_client_contacts on public.client_contacts;
create trigger audit_client_contacts
  after insert or update or delete on public.client_contacts
  for each row execute function private.audit_row();

drop trigger if exists audit_product_families on public.product_families;
create trigger audit_product_families
  after insert or update or delete on public.product_families
  for each row execute function private.audit_row();

drop trigger if exists audit_document_types on public.document_types;
create trigger audit_document_types
  after insert or update or delete on public.document_types
  for each row execute function private.audit_row();

drop trigger if exists audit_product_family_documents on public.product_family_documents;
create trigger audit_product_family_documents
  after insert or update or delete on public.product_family_documents
  for each row execute function private.audit_row();

drop trigger if exists audit_shipping_files on public.shipping_files;
create trigger audit_shipping_files
  after insert or update or delete on public.shipping_files
  for each row execute function private.audit_row();

drop trigger if exists audit_file_containers on public.file_containers;
create trigger audit_file_containers
  after insert or update or delete on public.file_containers
  for each row execute function private.audit_row();

drop trigger if exists audit_documents on public.documents;
create trigger audit_documents
  after insert or update or delete on public.documents
  for each row execute function private.audit_row();

drop trigger if exists audit_document_versions on public.document_versions;
create trigger audit_document_versions
  after insert or update or delete on public.document_versions
  for each row execute function private.audit_row();

drop trigger if exists audit_authorisations on public.authorisations;
create trigger audit_authorisations
  after insert or update or delete on public.authorisations
  for each row execute function private.audit_row();

-- 3b. Client Triggers (Search text and Archive guard)
create or replace function private.update_client_search_text()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.search_text := private.norm(
    coalesce(new.name, '') || ' ' ||
    coalesce(new.nif, '') || ' ' ||
    coalesce(new.trade_register_no, '') || ' ' ||
    coalesce(new.phone, '')
  );
  return new;
end;
$$;

drop trigger if exists client_search_text_trigger on public.clients;
create trigger client_search_text_trigger
  before insert or update on public.clients
  for each row execute function private.update_client_search_text();

-- 3c. File Triggers (Search text)
create or replace function private.update_file_search_text()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_containers text;
begin
  select coalesce(string_agg(fc.container_no, ' '), '')
  into v_containers
  from public.file_containers fc
  where fc.file_id = new.id;

  new.search_text := private.norm(
    coalesce(new.number, '') || ' ' ||
    coalesce(new.goods_description, '') || ' ' ||
    coalesce(new.bill_of_lading_no, '') || ' ' ||
    coalesce(new.invoice_no, '') || ' ' ||
    coalesce(new.declaration_no, '') || ' ' ||
    coalesce(new.client_reference, '') || ' ' ||
    coalesce(v_containers, '')
  );
  return new;
end;
$$;

drop trigger if exists file_search_text_trigger on public.shipping_files;
create trigger file_search_text_trigger
  before insert or update on public.shipping_files
  for each row execute function private.update_file_search_text();

create or replace function private.sync_container_search_text()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_file_id uuid;
begin
  if TG_OP = 'DELETE' then
    v_file_id := old.file_id;
  else
    v_file_id := new.file_id;
  end if;

  update public.shipping_files sf
  set updated_at = now()
  where sf.id = v_file_id;

  return null;
end;
$$;

drop trigger if exists container_sync_file_search_text on public.file_containers;
create trigger container_sync_file_search_text
  after insert or update or delete on public.file_containers
  for each row execute function private.sync_container_search_text();

create or replace function private.guard_client_archive()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.archived_at is distinct from old.archived_at then
    if not (select private.has_permission('clients.archive')) then
      raise exception using errcode = '42501', message = 'forbidden';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists client_archive_guard_trigger on public.clients;
create trigger client_archive_guard_trigger
  before update on public.clients
  for each row execute function private.guard_client_archive();

-- 4. Audit Log Immutability Trigger
create or replace function private.audit_log_immutable()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_log is append-only and cannot be modified or truncated';
end;
$$;

drop trigger if exists audit_log_immutable_trigger on public.audit_log;
create trigger audit_log_immutable_trigger
  before update or delete on public.audit_log
  for each statement execute function private.audit_log_immutable();

-- 5. User Profile Synchronization from auth.users
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
  v_phone text;
  v_locale text;
begin
  v_full_name := coalesce(
    new.raw_user_meta_data->>'full_name',
    split_part(coalesce(new.email, 'User'), '@', 1)
  );
  v_phone := new.raw_user_meta_data->>'phone';
  v_locale := coalesce(new.raw_user_meta_data->>'locale', 'fr');
  if v_locale not in ('fr', 'ar') then
    v_locale := 'fr';
  end if;

  insert into public.profiles (id, full_name, email, phone, locale)
  values (
    new.id,
    v_full_name,
    coalesce(new.email, ''),
    v_phone,
    v_locale
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = case when excluded.full_name <> '' then excluded.full_name else profiles.full_name end,
    updated_at = now();

  return new;
end;
$$;

-- Trigger on auth.users if auth schema exists
do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'auth') then
    drop trigger if exists on_auth_user_created on auth.users;
    create trigger on_auth_user_created
      after insert or update of email on auth.users
      for each row execute function private.handle_new_user();

    -- Idempotent backfill of profiles for existing users
    insert into public.profiles (id, full_name, email, phone, locale)
    select
      u.id,
      coalesce(u.raw_user_meta_data->>'full_name', split_part(coalesce(u.email, 'User'), '@', 1)),
      coalesce(u.email, ''),
      u.raw_user_meta_data->>'phone',
      case when u.raw_user_meta_data->>'locale' in ('fr', 'ar') then u.raw_user_meta_data->>'locale' else 'fr' end
    from auth.users u
    on conflict (id) do nothing;
  end if;
end $$;

-- ==========================================
-- File: 010_rls_policies.sql
-- ==========================================

-- =============================================================================
-- 010_rls_policies.sql
-- Transit DZ — Row-Level Security (RLS) Policies
-- Prerequisites: 000-008.sql
-- Safe to run more than once.
-- =============================================================================

-- 1. Firms
drop policy if exists firms_select on public.firms;
create policy firms_select on public.firms
  for select
  to authenticated
  using (id = (select private.current_firm_id()));

drop policy if exists firms_update on public.firms;
create policy firms_update on public.firms
  for update
  to authenticated
  using (id = (select private.current_firm_id()) and (select private.has_permission('firm.manage')))
  with check (id = (select private.current_firm_id()) and (select private.has_permission('firm.manage')));

-- 2. Profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select
  to authenticated
  using (id = auth.uid() or (select private.shares_firm(id)));

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- 3. Roles (Reference table)
drop policy if exists roles_select on public.roles;
create policy roles_select on public.roles
  for select
  to authenticated
  using (true);

-- 4. Permissions (Reference table)
drop policy if exists permissions_select on public.permissions;
create policy permissions_select on public.permissions
  for select
  to authenticated
  using (true);

-- 5. Role Permissions (Reference table)
drop policy if exists role_permissions_select on public.role_permissions;
create policy role_permissions_select on public.role_permissions
  for select
  to authenticated
  using (true);

-- 6. Memberships
drop policy if exists memberships_select on public.memberships;
create policy memberships_select on public.memberships
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or (
      firm_id = (select private.current_firm_id())
      and (select private.has_permission('members.read'))
    )
  );

-- 7. Member Roles
drop policy if exists member_roles_select on public.member_roles;
create policy member_roles_select on public.member_roles
  for select
  to authenticated
  using (
    membership_id = (select private.current_membership_id())
    or (
      firm_id = (select private.current_firm_id())
      and (select private.has_permission('members.read'))
    )
  );

-- 8. Delegates
drop policy if exists delegates_select on public.delegates;
create policy delegates_select on public.delegates
  for select
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('delegates.read'))
  );

-- 9. Invitations
drop policy if exists invitations_select on public.invitations;
create policy invitations_select on public.invitations
  for select
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('members.invite'))
  );

-- 10. Business Rules
drop policy if exists business_rules_select on public.business_rules;
create policy business_rules_select on public.business_rules
  for select
  to authenticated
  using (firm_id = (select private.current_firm_id()));

drop policy if exists business_rules_update on public.business_rules;
create policy business_rules_update on public.business_rules
  for update
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('rules.manage'))
  )
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('rules.manage'))
  );

-- 11. Notifications
drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications
  for select
  to authenticated
  using (user_id = auth.uid());

-- 12. Audit Log
drop policy if exists audit_log_select on public.audit_log;
create policy audit_log_select on public.audit_log
  for select
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('audit.read'))
  );

-- 13. Clients
drop policy if exists clients_select on public.clients;
create policy clients_select on public.clients
  for select
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('clients.read'))
  );

drop policy if exists clients_insert on public.clients;
create policy clients_insert on public.clients
  for insert
  to authenticated
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('clients.write'))
  );

drop policy if exists clients_update on public.clients;
create policy clients_update on public.clients
  for update
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('clients.write'))
  )
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('clients.write'))
  );

-- 14. Client Contacts
drop policy if exists client_contacts_select on public.client_contacts;
create policy client_contacts_select on public.client_contacts
  for select
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('clients.read'))
  );

drop policy if exists client_contacts_insert on public.client_contacts;
create policy client_contacts_insert on public.client_contacts
  for insert
  to authenticated
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('clients.write'))
  );

drop policy if exists client_contacts_update on public.client_contacts;
create policy client_contacts_update on public.client_contacts
  for update
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('clients.write'))
  )
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('clients.write'))
  );

drop policy if exists client_contacts_delete on public.client_contacts;
create policy client_contacts_delete on public.client_contacts
  for delete
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('clients.write'))
  );

-- 15. Product Families
drop policy if exists product_families_select on public.product_families;
create policy product_families_select on public.product_families
  for select
  to authenticated
  using (firm_id = (select private.current_firm_id()));

drop policy if exists product_families_insert on public.product_families;
create policy product_families_insert on public.product_families
  for insert
  to authenticated
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('checklists.manage'))
  );

drop policy if exists product_families_update on public.product_families;
create policy product_families_update on public.product_families
  for update
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('checklists.manage'))
  )
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('checklists.manage'))
  );

drop policy if exists product_families_delete on public.product_families;
create policy product_families_delete on public.product_families
  for delete
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('checklists.manage'))
  );

-- 16. Document Types
drop policy if exists document_types_select on public.document_types;
create policy document_types_select on public.document_types
  for select
  to authenticated
  using (firm_id = (select private.current_firm_id()));

drop policy if exists document_types_insert on public.document_types;
create policy document_types_insert on public.document_types
  for insert
  to authenticated
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('checklists.manage'))
  );

drop policy if exists document_types_update on public.document_types;
create policy document_types_update on public.document_types
  for update
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('checklists.manage'))
  )
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('checklists.manage'))
  );

drop policy if exists document_types_delete on public.document_types;
create policy document_types_delete on public.document_types
  for delete
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('checklists.manage'))
  );

-- 17. Product Family Documents
drop policy if exists product_family_docs_select on public.product_family_documents;
create policy product_family_docs_select on public.product_family_documents
  for select
  to authenticated
  using (
    exists (
      select 1 from public.product_families pf
      where pf.id = product_family_id
        and pf.firm_id = (select private.current_firm_id())
    )
  );

drop policy if exists product_family_docs_insert on public.product_family_documents;
create policy product_family_docs_insert on public.product_family_documents
  for insert
  to authenticated
  with check (
    (select private.has_permission('checklists.manage'))
    and exists (
      select 1 from public.product_families pf
      where pf.id = product_family_id
        and pf.firm_id = (select private.current_firm_id())
    )
  );

drop policy if exists product_family_docs_update on public.product_family_documents;
create policy product_family_docs_update on public.product_family_documents
  for update
  to authenticated
  using (
    (select private.has_permission('checklists.manage'))
    and exists (
      select 1 from public.product_families pf
      where pf.id = product_family_id
        and pf.firm_id = (select private.current_firm_id())
    )
  )
  with check (
    (select private.has_permission('checklists.manage'))
    and exists (
      select 1 from public.product_families pf
      where pf.id = product_family_id
        and pf.firm_id = (select private.current_firm_id())
    )
  );

drop policy if exists product_family_docs_delete on public.product_family_documents;
create policy product_family_docs_delete on public.product_family_documents
  for delete
  to authenticated
  using (
    (select private.has_permission('checklists.manage'))
    and exists (
      select 1 from public.product_families pf
      where pf.id = product_family_id
        and pf.firm_id = (select private.current_firm_id())
    )
  );

-- 15. Shipping Files
drop policy if exists shipping_files_select on public.shipping_files;
create policy shipping_files_select on public.shipping_files
  for select
  to authenticated
  using (
    (select private.can_see_file(id))
  );

drop policy if exists shipping_files_update on public.shipping_files;
create policy shipping_files_update on public.shipping_files
  for update
  to authenticated
  using (
    (select private.can_see_file(id))
    and (select private.has_permission('files.update'))
    and status = 'open'
  )
  with check (
    (select private.can_see_file(id))
    and (select private.has_permission('files.update'))
    and status = 'open'
  );

-- 16. File Containers
drop policy if exists file_containers_select on public.file_containers;
create policy file_containers_select on public.file_containers
  for select
  to authenticated
  using (
    (select private.can_see_file(file_id))
  );

drop policy if exists file_containers_insert on public.file_containers;
create policy file_containers_insert on public.file_containers
  for insert
  to authenticated
  with check (
    (select private.can_see_file(file_id))
    and (select private.has_permission('files.update'))
    and exists (
      select 1 from public.shipping_files sf
      where sf.id = file_id
        and sf.status = 'open'
    )
  );

drop policy if exists file_containers_update on public.file_containers;
create policy file_containers_update on public.file_containers
  for update
  to authenticated
  using (
    (select private.can_see_file(file_id))
    and (select private.has_permission('files.update'))
    and exists (
      select 1 from public.shipping_files sf
      where sf.id = file_id
        and sf.status = 'open'
    )
  )
  with check (
    (select private.can_see_file(file_id))
    and (select private.has_permission('files.update'))
    and exists (
      select 1 from public.shipping_files sf
      where sf.id = file_id
        and sf.status = 'open'
    )
  );

drop policy if exists file_containers_delete on public.file_containers;
create policy file_containers_delete on public.file_containers
  for delete
  to authenticated
  using (
    (select private.can_see_file(file_id))
    and (select private.has_permission('files.update'))
    and exists (
      select 1 from public.shipping_files sf
      where sf.id = file_id
        and sf.status = 'open'
    )
  );

-- 17. File Stage History
drop policy if exists file_stage_history_select on public.file_stage_history;
create policy file_stage_history_select on public.file_stage_history
  for select
  to authenticated
  using (
    (select private.can_see_file(file_id))
  );

-- 18. File Notes
drop policy if exists file_notes_select on public.file_notes;
create policy file_notes_select on public.file_notes
  for select
  to authenticated
  using (
    (select private.can_see_file(file_id))
  );

drop policy if exists file_notes_insert on public.file_notes;
create policy file_notes_insert on public.file_notes
  for insert
  to authenticated
  with check (
    (select private.can_see_file(file_id))
    and (select private.has_permission('files.update'))
    and created_by = auth.uid()
    and exists (
      select 1 from public.shipping_files sf
      where sf.id = file_id
        and sf.status = 'open'
    )
  );

-- 19. Documents
drop policy if exists documents_select on public.documents;
create policy documents_select on public.documents
  for select
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and deleted_at is null
    and (select private.has_permission('documents.read'))
    and (
      (file_id is not null and (select private.can_see_file(file_id)))
      or
      (file_id is null and (select private.has_permission('clients.read')))
    )
  );

-- 20. Document Versions
drop policy if exists document_versions_select on public.document_versions;
create policy document_versions_select on public.document_versions
  for select
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('documents.read'))
    and exists (
      select 1 from public.documents d
      where d.id = document_id
        and d.firm_id = (select private.current_firm_id())
        and d.deleted_at is null
        and (
          (d.file_id is not null and (select private.can_see_file(d.file_id)))
          or
          (d.file_id is null and (select private.has_permission('clients.read')))
        )
    )
  );

-- 21. Authorisations
drop policy if exists authorisations_select on public.authorisations;
create policy authorisations_select on public.authorisations
  for select
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('authorisations.read'))
    and (
      (file_id is not null and (select private.can_see_file(file_id)))
      or
      (file_id is null and (select private.has_permission('clients.read')))
    )
  );

drop policy if exists authorisations_insert on public.authorisations;
create policy authorisations_insert on public.authorisations
  for insert
  to authenticated
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('authorisations.write'))
    and (
      (file_id is not null and (select private.can_see_file(file_id)))
      or
      (file_id is null and (select private.has_permission('clients.read')))
    )
  );

drop policy if exists authorisations_update on public.authorisations;
create policy authorisations_update on public.authorisations
  for update
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('authorisations.write'))
    and (
      (file_id is not null and (select private.can_see_file(file_id)))
      or
      (file_id is null and (select private.has_permission('clients.read')))
    )
  )
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('authorisations.write'))
    and (
      (file_id is not null and (select private.can_see_file(file_id)))
      or
      (file_id is null and (select private.has_permission('clients.read')))
    )
  );

drop policy if exists authorisations_delete on public.authorisations;
create policy authorisations_delete on public.authorisations
  for delete
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('authorisations.write'))
    and (
      (file_id is not null and (select private.can_see_file(file_id)))
      or
      (file_id is null and (select private.has_permission('clients.read')))
    )
  );

-- ==========================================
-- File: 011_views.sql
-- ==========================================

-- =============================================================================
-- 011_views.sql
-- Transit DZ — Database Views (Security Invoker)
-- Prerequisites: 000-010.sql
-- Safe to run more than once.
-- =============================================================================

-- 1. Team Members View (Aggregated view with profile, roles, and signing authority status)
drop view if exists public.team_members cascade;
create view public.team_members with (security_invoker = true) as
select
  m.id,
  m.firm_id,
  m.user_id,
  p.full_name,
  p.email,
  p.phone,
  m.status,
  m.joined_at,
  m.deactivated_at,
  coalesce(
    (
      select array_agg(mr.role_key order by r.sort)
      from public.member_roles mr
      join public.roles r on r.key = mr.role_key
      where mr.membership_id = m.id
    ),
    array[]::text[]
  ) as role_keys,
  private.membership_can_sign(m.id) as can_sign,
  m.updated_at
from public.memberships m
join public.profiles p on p.id = m.user_id;

comment on view public.team_members is 'Aggregated firm members with roles and signing authority status';
grant select on public.team_members to authenticated;

-- 2. File Deadlines View (Live deadlines of open clearance files)
drop view if exists public.file_deadlines cascade;
create view public.file_deadlines with (security_invoker = true) as
with raw_deadlines as (
  -- 1. Declaration due: arrived_on + declaration_window_days (until lodged)
  select
    sf.firm_id,
    sf.id as file_id,
    'declaration_due'::text as kind,
    null::uuid as authorisation_id,
    (sf.arrived_on + (select private.rule_int('declaration_window_days'))) as due_on
  from public.shipping_files sf
  where sf.status = 'open'
    and sf.arrived_on is not null
    and sf.declaration_status != 'lodged'

  union all

  -- 2. Storage ends: arrived_on + temporary_storage_days (until released)
  select
    sf.firm_id,
    sf.id as file_id,
    'storage_ends'::text as kind,
    null::uuid as authorisation_id,
    (sf.arrived_on + (select private.rule_int('temporary_storage_days'))) as due_on
  from public.shipping_files sf
  where sf.status = 'open'
    and sf.arrived_on is not null
    and sf.released_on is null

  union all

  -- 3. Removal due: released_on + removal_after_release_days (until removed)
  select
    sf.firm_id,
    sf.id as file_id,
    'removal_due'::text as kind,
    null::uuid as authorisation_id,
    (sf.released_on + (select private.rule_int('removal_after_release_days'))) as due_on
  from public.shipping_files sf
  where sf.status = 'open'
    and sf.released_on is not null
    and sf.removed_on is null

  union all

  -- 4. Authorisation expires: expires_on of obtained authorisations
  select
    a.firm_id,
    a.file_id,
    'authorisation_expires'::text as kind,
    a.id as authorisation_id,
    a.expires_on as due_on
  from public.authorisations a
  join public.shipping_files sf on sf.id = a.file_id
  where sf.status = 'open'
    and a.status = 'obtained'
    and a.expires_on is not null
)
select
  rd.firm_id,
  rd.file_id,
  rd.kind,
  rd.authorisation_id,
  rd.due_on,
  (rd.due_on - private.today_dz()) as days_left,
  case
    when (rd.due_on - private.today_dz()) < 0 then 'overdue'
    when rd.kind = 'authorisation_expires' and (rd.due_on - private.today_dz()) <= (select private.rule_int('authorisation_warning_days')) then 'soon'
    when rd.kind != 'authorisation_expires' and (rd.due_on - private.today_dz()) <= (select private.rule_int('deadline_warning_days')) then 'soon'
    else 'ok'
  end as severity
from raw_deadlines rd;

comment on view public.file_deadlines is 'Live operational deadlines for open files';
grant select on public.file_deadlines to authenticated;

-- 3. File Checklist View (Computed requirements checklist for files)
drop view if exists public.file_checklist cascade;
create view public.file_checklist with (security_invoker = true) as
select
  sf.id as file_id,
  dt.id as document_type_id,
  ld.document_id,
  coalesce(ld.status::text, 'missing') as status,
  sf.number as file_number,
  sf.status as file_status,
  sf.client_id,
  c.name as client_name,
  sf.assigned_to,
  dt.name as document_type_name,
  dt.scope as document_type_scope,
  dt.sort as document_type_sort,
  nd.next_deadline_on,
  ld.version_id,
  ld.version_no,
  ld.original_name,
  ld.size_bytes,
  ld.uploaded_at,
  ld.uploaded_by,
  ld.uploader_name,
  ld.rejected_reason
from public.shipping_files sf
join public.clients c on c.id = sf.client_id
join public.product_family_documents pfd on pfd.product_family_id = sf.product_family_id and pfd.required = true
join public.document_types dt on dt.id = pfd.document_type_id and dt.archived_at is null
left join lateral (
  select
    fd.due_on as next_deadline_on
  from public.file_deadlines fd
  where fd.file_id = sf.id
  order by
    case fd.severity
      when 'overdue' then 1
      when 'soon' then 2
      when 'ok' then 3
      else 4
    end,
    fd.due_on asc
  limit 1
) nd on true
left join lateral (
  select
    d.id as document_id,
    dv.id as version_id,
    dv.version_no,
    dv.original_name,
    dv.size_bytes,
    dv.uploaded_at,
    dv.uploaded_by,
    p.full_name as uploader_name,
    dv.status,
    dv.rejected_reason
  from public.documents d
  left join public.document_versions dv on dv.id = d.current_version_id
  left join public.profiles p on p.id = dv.uploaded_by
  where d.document_type_id = dt.id
    and d.firm_id = sf.firm_id
    and d.deleted_at is null
    and (
      (dt.scope = 'file' and d.file_id = sf.id)
      or
      (dt.scope = 'client' and d.client_id = sf.client_id and d.file_id is null)
    )
  order by d.created_at desc
  limit 1
) ld on true;

comment on view public.file_checklist is 'Live document checklist per file, resolving file and client scoped requirements';
grant select on public.file_checklist to authenticated;

-- 4. File List View (Optimized for the Files table and lists)
drop view if exists public.file_list cascade;
create view public.file_list with (security_invoker = true) as
select
  sf.id,
  sf.firm_id,
  sf.number,
  sf.stage,
  sf.status,
  sf.client_id,
  c.name as client_name,
  sf.assigned_to,
  p.full_name as assignee_name,
  sf.goods_description,
  sf.arrived_on,
  sf.declaration_status,
  sf.customs_channel,
  nd.next_deadline_on,
  nd.next_deadline_kind,
  nd.next_deadline_severity,
  coalesce(
    (
      select count(*)
      from public.file_checklist fc
      where fc.file_id = sf.id
        and fc.status in ('missing', 'rejected')
    ),
    0
  )::bigint as missing_count,
  sf.updated_at,
  sf.created_at,
  private.norm(coalesce(sf.search_text, '') || ' ' || coalesce(c.name, '')) as search_text
from public.shipping_files sf
join public.clients c on c.id = sf.client_id
left join public.profiles p on p.id = sf.assigned_to
left join lateral (
  select
    fd.due_on as next_deadline_on,
    fd.kind as next_deadline_kind,
    fd.severity as next_deadline_severity
  from public.file_deadlines fd
  where fd.file_id = sf.id
  order by
    case fd.severity
      when 'overdue' then 1
      when 'soon' then 2
      when 'ok' then 3
      else 4
    end,
    fd.due_on asc
  limit 1
) nd on sf.status = 'open';

comment on view public.file_list is 'Overview view for the Files module with client, assignee, and nearest deadline';
grant select on public.file_list to authenticated;

-- ==========================================
-- File: 012a_functions_context_firm.sql
-- ==========================================

-- =============================================================================
-- 012a_functions_context_firm.sql
-- Transit DZ — Context, Firm Creation, and Invitations Functions
-- Prerequisites: 000-011.sql
-- Safe to run more than once.
-- =============================================================================

-- Seed default business rules for a newly created firm
create or replace function private.seed_firm_defaults(p_firm_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.business_rules (firm_id, key, value) values
    (p_firm_id, 'declaration_window_days', '21'::jsonb),
    (p_firm_id, 'temporary_storage_days', '21'::jsonb),
    (p_firm_id, 'removal_after_release_days', '15'::jsonb),
    (p_firm_id, 'deadline_warning_days', '3'::jsonb),
    (p_firm_id, 'authorisation_warning_days', '15'::jsonb),
    (p_firm_id, 'delegate_notice_days', '8'::jsonb),
    (p_firm_id, 'bad_required_before_declaration', 'true'::jsonb),
    (p_firm_id, 'bad_required_from', '"2026-09-21"'::jsonb),
    (p_firm_id, 'undeclared_may_prepare', 'true'::jsonb),
    (p_firm_id, 'file_number_prefix', '"DT"'::jsonb)
  on conflict (firm_id, key) do nothing;

  -- Seed Product Families (Section 15.1)
  insert into public.product_families (firm_id, name) values
    (p_firm_id, 'Marchandises générales'),
    (p_firm_id, 'Produits alimentaires et agricoles'),
    (p_firm_id, 'Équipements et machines industriels'),
    (p_firm_id, 'Électronique et matériel électrique'),
    (p_firm_id, 'Véhicules et pièces détachées'),
    (p_firm_id, 'Produits chimiques et cosmétiques')
  on conflict (firm_id, name) do nothing;

  -- Seed Document Types (Section 15.1)
  insert into public.document_types (firm_id, name, scope, sort) values
    (p_firm_id, 'Connaissement', 'file', 1),
    (p_firm_id, 'Facture domiciliée', 'file', 2),
    (p_firm_id, 'Liste de colisage', 'file', 3),
    (p_firm_id, 'Certificat d''origine', 'file', 4),
    (p_firm_id, 'Déclaration de valeur', 'file', 5),
    (p_firm_id, 'Bon à délivrer', 'file', 6),
    (p_firm_id, 'Autorisation ou certificat', 'file', 7),
    (p_firm_id, 'Autre document', 'file', 8),
    (p_firm_id, 'Copie du registre de commerce', 'client', 9),
    (p_firm_id, 'Mandat', 'client', 10)
  on conflict (firm_id, name) do nothing;

  -- Seed Matrix: Universal required documents (R across all families)
  insert into public.product_family_documents (product_family_id, document_type_id, required)
  select pf.id, dt.id, true
  from public.product_families pf
  cross join public.document_types dt
  where pf.firm_id = p_firm_id
    and dt.firm_id = p_firm_id
    and dt.name in (
      'Connaissement',
      'Facture domiciliée',
      'Liste de colisage',
      'Certificat d''origine',
      'Déclaration de valeur',
      'Bon à délivrer',
      'Copie du registre de commerce',
      'Mandat'
    )
  on conflict (product_family_id, document_type_id) do nothing;

  -- Seed Matrix: 'Autre document' is optional (O across all families)
  insert into public.product_family_documents (product_family_id, document_type_id, required)
  select pf.id, dt.id, false
  from public.product_families pf
  cross join public.document_types dt
  where pf.firm_id = p_firm_id
    and dt.firm_id = p_firm_id
    and dt.name = 'Autre document'
  on conflict (product_family_id, document_type_id) do nothing;

  -- Seed Matrix: 'Autorisation ou certificat' is R for Food and Chemicals, O for others
  insert into public.product_family_documents (product_family_id, document_type_id, required)
  select pf.id, dt.id,
    case
      when pf.name in ('Produits alimentaires et agricoles', 'Produits chimiques et cosmétiques') then true
      else false
    end
  from public.product_families pf
  cross join public.document_types dt
  where pf.firm_id = p_firm_id
    and dt.firm_id = p_firm_id
    and dt.name = 'Autorisation ou certificat'
  on conflict (product_family_id, document_type_id) do nothing;
end;
$$;

-- Returns full context for the authenticated caller
create or replace function public.get_my_context()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile jsonb;
  v_membership record;
  v_firm jsonb := null;
  v_membership_json jsonb := null;
  v_roles text[] := array[]::text[];
  v_permissions text[] := array[]::text[];
  v_can_sign boolean := false;
  v_delegate jsonb := null;
  v_deactivated boolean := false;
begin
  if v_uid is null then
    return null;
  end if;

  -- 1. Profile
  select jsonb_build_object(
    'id', p.id,
    'full_name', p.full_name,
    'email', p.email,
    'phone', p.phone,
    'locale', p.locale
  ) into v_profile
  from public.profiles p
  where p.id = v_uid;

  -- 2. Membership
  select m.id, m.firm_id, m.status, f.name as firm_name
  into v_membership
  from public.memberships m
  join public.firms f on f.id = m.firm_id
  where m.user_id = v_uid
  limit 1;

  if v_membership.id is not null then
    if v_membership.status = 'active' then
      v_firm := jsonb_build_object('id', v_membership.firm_id, 'name', v_membership.firm_name);
      v_membership_json := jsonb_build_object('id', v_membership.id, 'status', v_membership.status);

      -- Roles
      select coalesce(array_agg(mr.role_key order by r.sort), array[]::text[])
      into v_roles
      from public.member_roles mr
      join public.roles r on r.key = mr.role_key
      where mr.membership_id = v_membership.id;

      -- Permissions
      select coalesce(array_agg(distinct rp.permission_key), array[]::text[])
      into v_permissions
      from public.member_roles mr
      join public.role_permissions rp on rp.role_key = mr.role_key
      where mr.membership_id = v_membership.id;

      -- Can Sign
      v_can_sign := private.membership_can_sign(v_membership.id);

      -- Delegate record
      select jsonb_build_object(
        'id', d.id,
        'kind', d.kind,
        'tasks', d.tasks,
        'customs_reference', d.customs_reference,
        'declared_on', d.declared_on,
        'cancelled_on', d.cancelled_on,
        'customs_notified_on', d.customs_notified_on
      ) into v_delegate
      from public.delegates d
      where d.membership_id = v_membership.id
        and d.cancelled_on is null
      limit 1;
    else
      v_deactivated := true;
      v_membership_json := jsonb_build_object('id', v_membership.id, 'status', v_membership.status);
    end if;
  end if;

  return jsonb_build_object(
    'user', jsonb_build_object('id', v_uid, 'email', (v_profile->>'email')),
    'profile', v_profile,
    'firm', v_firm,
    'membership', v_membership_json,
    'roles', v_roles,
    'permissions', v_permissions,
    'can_sign', v_can_sign,
    'delegate', v_delegate,
    'deactivated', v_deactivated
  );
end;
$$;

-- Create firm and assign caller as owner
create or replace function public.create_firm(
  p_name text,
  p_phone text default null,
  p_city text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_firm_id uuid;
  v_membership_id uuid;
begin
  if v_uid is null then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  -- Ensure profile exists
  if not exists (select 1 from public.profiles where id = v_uid) then
    insert into public.profiles (id, full_name, email, locale)
    values (v_uid, 'Broker', '', 'fr')
    on conflict (id) do nothing;
  end if;

  -- Ensure user does not already have a membership
  if exists (select 1 from public.memberships where user_id = v_uid) then
    raise exception using errcode = 'P0001', message = 'already_member';
  end if;

  -- Create firm
  insert into public.firms (name, phone, city)
  values (trim(p_name), trim(p_phone), trim(p_city))
  returning id into v_firm_id;

  -- Create membership
  insert into public.memberships (firm_id, user_id, status)
  values (v_firm_id, v_uid, 'active')
  returning id into v_membership_id;

  -- Assign owner role
  insert into public.member_roles (firm_id, membership_id, role_key)
  values (v_firm_id, v_membership_id, 'owner');

  -- Seed firm defaults
  perform private.seed_firm_defaults(v_firm_id);

  return v_firm_id;
end;
$$;

-- Create an invitation link
create or replace function public.create_invitation(
  p_role_keys text[],
  p_email text default null,
  p_expires_in_days integer default 7
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid := private.current_firm_id();
  v_uid uuid := auth.uid();
  v_invitation_id uuid;
  v_token text;
  v_token_hash text;
  v_days integer;
begin
  if not private.has_permission('members.invite') then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  if p_role_keys is null or cardinality(p_role_keys) = 0 then
    raise exception using errcode = 'P0001', message = 'no_roles';
  end if;

  -- Validate roles
  if exists (
    select 1 from unnest(p_role_keys) r
    where not exists (select 1 from public.roles where key = r)
  ) then
    raise exception using errcode = 'P0001', message = 'no_roles';
  end if;

  v_days := greatest(1, least(coalesce(p_expires_in_days, 7), 30));
  v_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  v_token_hash := encode(sha256(convert_to(v_token, 'UTF8')), 'hex');

  insert into public.invitations (
    firm_id,
    email,
    role_keys,
    token_hash,
    expires_at,
    created_by
  ) values (
    v_firm_id,
    nullif(trim(p_email), ''),
    p_role_keys,
    v_token_hash,
    now() + (v_days || ' days')::interval,
    v_uid
  )
  returning id into v_invitation_id;

  return jsonb_build_object(
    'id', v_invitation_id,
    'token', v_token
  );
end;
$$;

-- Revoke a pending invitation
create or replace function public.revoke_invitation(p_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid := private.current_firm_id();
begin
  if not private.has_permission('members.invite') then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  update public.invitations
  set status = 'revoked', updated_at = now()
  where id = p_invitation_id
    and firm_id = v_firm_id
    and status = 'pending';

  if not found then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;
end;
$$;

-- Public/Anon preview of an invitation token
create or replace function public.get_invitation_preview(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token_hash text;
  v_inv record;
begin
  if p_token is null or length(p_token) < 32 then
    return jsonb_build_object('status', 'invalid');
  end if;

  v_token_hash := encode(sha256(convert_to(p_token, 'UTF8')), 'hex');

  select i.id, i.firm_id, i.email, i.role_keys, i.status, i.expires_at, f.name as firm_name
  into v_inv
  from public.invitations i
  join public.firms f on f.id = i.firm_id
  where i.token_hash = v_token_hash;

  if v_inv.id is null then
    return jsonb_build_object('status', 'invalid');
  end if;

  if v_inv.status = 'revoked' then
    return jsonb_build_object('status', 'revoked', 'firm_name', v_inv.firm_name);
  elsif v_inv.status = 'accepted' then
    return jsonb_build_object('status', 'used', 'firm_name', v_inv.firm_name);
  elsif v_inv.expires_at < now() then
    return jsonb_build_object('status', 'expired', 'firm_name', v_inv.firm_name);
  end if;

  return jsonb_build_object(
    'status', 'pending',
    'firm_name', v_inv.firm_name,
    'role_keys', v_inv.role_keys,
    'email_required', (v_inv.email is not null),
    'expires_at', v_inv.expires_at
  );
end;
$$;

-- Accept an invitation as the signed-in user
create or replace function public.accept_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_token_hash text;
  v_inv record;
  v_caller_email text;
  v_membership_id uuid;
begin
  if v_uid is null then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  -- Caller must not already have a firm membership
  if exists (select 1 from public.memberships where user_id = v_uid) then
    raise exception using errcode = 'P0001', message = 'already_member';
  end if;

  v_token_hash := encode(sha256(convert_to(p_token, 'UTF8')), 'hex');

  select i.*
  into v_inv
  from public.invitations i
  where i.token_hash = v_token_hash;

  if v_inv.id is null or v_inv.status <> 'pending' or v_inv.expires_at < now() then
    raise exception using errcode = 'P0001', message = 'invitation_invalid';
  end if;

  select p.email into v_caller_email from public.profiles p where p.id = v_uid;

  if v_inv.email is not null and lower(coalesce(v_caller_email, '')) <> lower(v_inv.email) then
    raise exception using errcode = 'P0001', message = 'invitation_email_mismatch';
  end if;

  -- Create membership
  insert into public.memberships (firm_id, user_id, status)
  values (v_inv.firm_id, v_uid, 'active')
  returning id into v_membership_id;

  -- Assign invited roles
  insert into public.member_roles (firm_id, membership_id, role_key)
  select v_inv.firm_id, v_membership_id, r from unnest(v_inv.role_keys) r;

  -- Mark accepted
  update public.invitations
  set status = 'accepted', accepted_by = v_uid, accepted_at = now(), updated_at = now()
  where id = v_inv.id;

  -- Notify inviter
  if v_inv.created_by is not null then
    insert into public.notifications (firm_id, user_id, type, payload)
    values (
      v_inv.firm_id,
      v_inv.created_by,
      'invitation_accepted',
      jsonb_build_object('membership_id', v_membership_id, 'user_id', v_uid, 'email', v_caller_email)
    );
  end if;

  return v_membership_id;
end;
$$;

-- Function Execution Grants
revoke execute on function public.get_my_context() from public, anon;
grant execute on function public.get_my_context() to authenticated;

revoke execute on function public.create_firm(text, text, text) from public, anon;
grant execute on function public.create_firm(text, text, text) to authenticated;

revoke execute on function public.create_invitation(text[], text, integer) from public, anon;
grant execute on function public.create_invitation(text[], text, integer) to authenticated;

revoke execute on function public.revoke_invitation(uuid) from public, anon;
grant execute on function public.revoke_invitation(uuid) to authenticated;

revoke execute on function public.get_invitation_preview(text) from public;
grant execute on function public.get_invitation_preview(text) to authenticated, anon;

revoke execute on function public.accept_invitation(text) from public, anon;
grant execute on function public.accept_invitation(text) to authenticated;

-- ==========================================
-- File: 012b_functions_team_delegates.sql
-- ==========================================

-- =============================================================================
-- 012b_functions_team_delegates.sql
-- Transit DZ — Team Management, Member Roles, and Delegate Signing Authority
-- Prerequisites: 000-011.sql, 012a_functions_context_firm.sql
-- Safe to run more than once.
-- =============================================================================

-- Change a member's roles
create or replace function public.set_member_roles(
  p_membership_id uuid,
  p_role_keys text[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid := private.current_firm_id();
  v_target_user_id uuid;
  v_is_target_owner boolean;
  v_new_has_owner boolean;
  v_other_owners integer;
begin
  if not private.has_permission('members.manage_roles') then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  if p_role_keys is null or cardinality(p_role_keys) = 0 then
    raise exception using errcode = 'P0001', message = 'no_roles';
  end if;

  -- Lock firm to serialize role management
  perform 1 from public.firms where id = v_firm_id for update;

  select m.user_id into v_target_user_id
  from public.memberships m
  where m.id = p_membership_id and m.firm_id = v_firm_id;

  if v_target_user_id is null then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;

  -- Guard against removing last owner
  select exists (
    select 1 from public.member_roles where membership_id = p_membership_id and role_key = 'owner'
  ) into v_is_target_owner;

  v_new_has_owner := ('owner' = any(p_role_keys));

  if v_is_target_owner and not v_new_has_owner then
    select count(*) into v_other_owners
    from public.member_roles mr
    join public.memberships m on m.id = mr.membership_id
    where m.firm_id = v_firm_id
      and m.status = 'active'
      and mr.role_key = 'owner'
      and mr.membership_id <> p_membership_id;

    if v_other_owners = 0 then
      raise exception using errcode = 'P0001', message = 'last_owner';
    end if;
  end if;

  delete from public.member_roles where membership_id = p_membership_id;

  insert into public.member_roles (firm_id, membership_id, role_key)
  select v_firm_id, p_membership_id, r from unnest(p_role_keys) r;

  -- Notify user if not changing own roles
  if v_target_user_id <> auth.uid() then
    insert into public.notifications (firm_id, user_id, type, payload)
    values (
      v_firm_id,
      v_target_user_id,
      'roles_changed',
      jsonb_build_object('roles', p_role_keys)
    );
  end if;
end;
$$;

-- Deactivate a team member
create or replace function public.deactivate_member(p_membership_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid := private.current_firm_id();
  v_is_owner boolean;
  v_other_owners integer;
begin
  if not private.has_permission('members.deactivate') then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  -- Guard against deactivating last owner
  select exists (
    select 1 from public.member_roles where membership_id = p_membership_id and role_key = 'owner'
  ) into v_is_owner;

  if v_is_owner then
    select count(*) into v_other_owners
    from public.member_roles mr
    join public.memberships m on m.id = mr.membership_id
    where m.firm_id = v_firm_id
      and m.status = 'active'
      and mr.role_key = 'owner'
      and mr.membership_id <> p_membership_id;

    if v_other_owners = 0 then
      raise exception using errcode = 'P0001', message = 'last_owner';
    end if;
  end if;

  update public.memberships
  set status = 'deactivated', deactivated_at = now(), updated_at = now()
  where id = p_membership_id and firm_id = v_firm_id;

  if not found then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;
end;
$$;

-- Reactivate a team member
create or replace function public.reactivate_member(p_membership_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid := private.current_firm_id();
begin
  if not private.has_permission('members.deactivate') then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  update public.memberships
  set status = 'active', deactivated_at = null, updated_at = now()
  where id = p_membership_id and firm_id = v_firm_id;

  if not found then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;
end;
$$;

-- Add or update a delegate signing authority record
create or replace function public.upsert_delegate(
  p_membership_id uuid,
  p_kind public.delegate_kind,
  p_tasks public.delegate_task[],
  p_customs_reference text,
  p_declared_on date,
  p_notes text default null,
  p_customs_notified_on date default null,
  p_delegate_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid := private.current_firm_id();
  v_result_id uuid;
begin
  if not private.has_permission('delegates.manage') then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  -- Ensure membership belongs to caller's firm
  if not exists (select 1 from public.memberships where id = p_membership_id and firm_id = v_firm_id) then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;

  if p_delegate_id is null then
    -- Check if active record already exists for this member
    if exists (
      select 1 from public.delegates
      where membership_id = p_membership_id and cancelled_on is null
    ) then
      raise exception using errcode = 'P0001', message = 'delegate_exists';
    end if;

    insert into public.delegates (
      firm_id,
      membership_id,
      kind,
      tasks,
      customs_reference,
      declared_on,
      notes,
      customs_notified_on
    ) values (
      v_firm_id,
      p_membership_id,
      p_kind,
      coalesce(p_tasks, '{}'::public.delegate_task[]),
      trim(p_customs_reference),
      p_declared_on,
      p_notes,
      p_customs_notified_on
    )
    returning id into v_result_id;
  else
    update public.delegates
    set
      kind = p_kind,
      tasks = coalesce(p_tasks, '{}'::public.delegate_task[]),
      customs_reference = trim(p_customs_reference),
      declared_on = p_declared_on,
      notes = p_notes,
      customs_notified_on = coalesce(p_customs_notified_on, customs_notified_on),
      updated_at = now()
    where id = p_delegate_id and firm_id = v_firm_id
    returning id into v_result_id;

    if not found then
      raise exception using errcode = 'P0002', message = 'not_found';
    end if;
  end if;

  return v_result_id;
end;
$$;

-- Cancel a delegate signing authority record
create or replace function public.cancel_delegate(
  p_delegate_id uuid,
  p_cancelled_on date default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid := private.current_firm_id();
begin
  if not private.has_permission('delegates.manage') then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  update public.delegates
  set
    cancelled_on = coalesce(p_cancelled_on, private.today_dz()),
    updated_at = now()
  where id = p_delegate_id
    and firm_id = v_firm_id
    and cancelled_on is null;

  if not found then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;
end;
$$;

-- Function Execution Grants
revoke execute on function public.set_member_roles(uuid, text[]) from public, anon;
grant execute on function public.set_member_roles(uuid, text[]) to authenticated;

revoke execute on function public.deactivate_member(uuid) from public, anon;
grant execute on function public.deactivate_member(uuid) to authenticated;

revoke execute on function public.reactivate_member(uuid) from public, anon;
grant execute on function public.reactivate_member(uuid) to authenticated;

revoke execute on function public.upsert_delegate(uuid, public.delegate_kind, public.delegate_task[], text, date, text, date, uuid) from public, anon;
grant execute on function public.upsert_delegate(uuid, public.delegate_kind, public.delegate_task[], text, date, text, date, uuid) to authenticated;

revoke execute on function public.cancel_delegate(uuid, date) from public, anon;
grant execute on function public.cancel_delegate(uuid, date) to authenticated;

-- ==========================================
-- File: 013_functions_files.sql
-- ==========================================

-- =============================================================================
-- 013_functions_files.sql
-- Transit DZ — File Management, Stage Progression, Assignment, and Delivery Orders
-- Prerequisites: 000-011.sql
-- Safe to run more than once.
-- =============================================================================

-- 1. create_file
create or replace function public.create_file(
  p_client_id uuid,
  p_product_family_id uuid,
  p_goods_description text,
  p_assigned_to uuid default null,
  p_stage public.stage_key default 'pre_domiciliation',
  p_client_reference text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_file_id uuid;
  v_file_number text;
  v_prefix text;
  v_year integer;
  v_next_number integer;
  v_assigned_to uuid;
  v_creator_name text;
  v_stage public.stage_key;
begin
  -- Check permission
  if not (select private.has_permission('files.create')) then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  v_firm_id := (select private.current_firm_id());
  if v_firm_id is null then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  -- Validate client
  if not exists (
    select 1 from public.clients c
    where c.id = p_client_id
      and c.firm_id = v_firm_id
      and c.archived_at is null
  ) then
    raise exception using errcode = 'P0002', message = 'client_not_found';
  end if;

  -- Validate product family
  if not exists (
    select 1 from public.product_families pf
    where pf.id = p_product_family_id
      and pf.firm_id = v_firm_id
      and pf.archived_at is null
  ) then
    raise exception using errcode = 'P0002', message = 'product_family_not_found';
  end if;

  -- Validate goods description
  if p_goods_description is null or trim(p_goods_description) = '' then
    raise exception using errcode = 'P0001', message = 'goods_description_required';
  end if;

  -- Determine and validate assignee
  v_assigned_to := coalesce(p_assigned_to, auth.uid());
  if v_assigned_to is not null then
    if not exists (
      select 1 from public.memberships m
      where m.user_id = v_assigned_to
        and m.firm_id = v_firm_id
        and m.status = 'active'
    ) then
      raise exception using errcode = 'P0001', message = 'assignee_not_member';
    end if;
  end if;

  v_stage := coalesce(p_stage, 'pre_domiciliation');

  -- Generate atomic file number: prefix-year-00000
  v_prefix := coalesce(private.rule_text('file_number_prefix'), 'DT');
  v_year := extract(year from private.today_dz())::integer;

  insert into public.file_counters (firm_id, year, last_number)
  values (v_firm_id, v_year, 1)
  on conflict (firm_id, year)
  do update set last_number = file_counters.last_number + 1
  returning last_number into v_next_number;

  v_file_number := v_prefix || '-' || v_year::text || '-' || lpad(v_next_number::text, 5, '0');

  -- Insert shipping file
  insert into public.shipping_files (
    firm_id,
    number,
    client_id,
    product_family_id,
    goods_description,
    client_reference,
    assigned_to,
    created_by,
    status,
    stage
  ) values (
    v_firm_id,
    v_file_number,
    p_client_id,
    p_product_family_id,
    trim(p_goods_description),
    nullif(trim(p_client_reference), ''),
    v_assigned_to,
    auth.uid(),
    'open',
    v_stage
  ) returning id into v_file_id;

  -- Insert initial stage history
  insert into public.file_stage_history (
    firm_id,
    file_id,
    from_stage,
    to_stage,
    changed_by,
    note
  ) values (
    v_firm_id,
    v_file_id,
    null,
    v_stage,
    auth.uid(),
    'File created'
  );

  -- Notify assignee if not the creator
  if v_assigned_to is not null and v_assigned_to is distinct from auth.uid() then
    select p.full_name into v_creator_name
    from public.profiles p
    where p.id = auth.uid();

    insert into public.notifications (
      user_id,
      type,
      file_id,
      payload
    ) values (
      v_assigned_to,
      'file_assigned',
      v_file_id,
      jsonb_build_object(
        'number', v_file_number,
        'assigned_by_name', coalesce(v_creator_name, 'Un collaborateur')
      )
    );
  end if;

  return jsonb_build_object(
    'id', v_file_id,
    'number', v_file_number
  );
end;
$$;

revoke execute on function public.create_file(uuid, uuid, text, uuid, public.stage_key, text) from public, anon;
grant execute on function public.create_file(uuid, uuid, text, uuid, public.stage_key, text) to authenticated;

-- 2. change_stage
create or replace function public.change_stage(
  p_file_id uuid,
  p_to_stage public.stage_key,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_status public.file_status;
  v_current_stage public.stage_key;
  v_declaration_status public.declaration_status;
begin
  if not (select private.has_permission('files.change_stage')) then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  if not (select private.can_see_file(p_file_id)) then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;

  v_firm_id := (select private.current_firm_id());

  -- Lock file for update
  select status, stage, declaration_status
  into v_status, v_current_stage, v_declaration_status
  from public.shipping_files
  where id = p_file_id
    and firm_id = v_firm_id
  for update;

  if v_status is null then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;

  if v_status != 'open' then
    raise exception using errcode = 'P0001', message = 'file_not_open';
  end if;

  -- Moving backwards requires a mandatory note
  if p_to_stage < v_current_stage then
    if p_note is null or trim(p_note) = '' then
      raise exception using errcode = 'P0001', message = 'stage_backwards_needs_note';
    end if;
  end if;

  -- Reaching inspection or later requires a lodged declaration
  if p_to_stage in ('inspection', 'duties', 'release', 'delivery_invoicing') then
    if v_declaration_status != 'lodged' then
      raise exception using errcode = 'P0001', message = 'declaration_not_lodged';
    end if;
  end if;

  -- Update stage
  update public.shipping_files
  set stage = p_to_stage,
      updated_at = now()
  where id = p_file_id;

  -- Record stage history
  insert into public.file_stage_history (
    firm_id,
    file_id,
    from_stage,
    to_stage,
    changed_by,
    note
  ) values (
    v_firm_id,
    p_file_id,
    v_current_stage,
    p_to_stage,
    auth.uid(),
    nullif(trim(p_note), '')
  );
end;
$$;

revoke execute on function public.change_stage(uuid, public.stage_key, text) from public, anon;
grant execute on function public.change_stage(uuid, public.stage_key, text) to authenticated;

-- 3. assign_files
create or replace function public.assign_files(
  p_file_ids uuid[],
  p_assignee uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_assignee_name text;
  v_actor_name text;
  v_file_id uuid;
  v_file_number text;
begin
  if not (select private.has_permission('files.assign')) then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  if p_file_ids is null or array_length(p_file_ids, 1) is null then
    return;
  end if;

  if array_length(p_file_ids, 1) > 50 then
    raise exception using errcode = 'P0001', message = 'too_many_files';
  end if;

  v_firm_id := (select private.current_firm_id());

  -- Validate assignee membership
  if p_assignee is not null then
    if not exists (
      select 1 from public.memberships m
      where m.user_id = p_assignee
        and m.firm_id = v_firm_id
        and m.status = 'active'
    ) then
      raise exception using errcode = 'P0001', message = 'assignee_not_member';
    end if;
  end if;

  select p.full_name into v_actor_name
  from public.profiles p
  where p.id = auth.uid();

  foreach v_file_id in array p_file_ids loop
    if (select private.can_see_file(v_file_id)) then
      update public.shipping_files
      set assigned_to = p_assignee,
          updated_at = now()
      where id = v_file_id
        and firm_id = v_firm_id
        and status = 'open'
      returning number into v_file_number;

      -- Notify assignee if assigned to someone else
      if v_file_number is not null and p_assignee is not null and p_assignee is distinct from auth.uid() then
        insert into public.notifications (
          user_id,
          type,
          file_id,
          payload
        ) values (
          p_assignee,
          'file_assigned',
          v_file_id,
          jsonb_build_object(
            'number', v_file_number,
            'assigned_by_name', coalesce(v_actor_name, 'Un collaborateur')
          )
        );
      end if;
    end if;
  end loop;
end;
$$;

revoke execute on function public.assign_files(uuid[], uuid) from public, anon;
grant execute on function public.assign_files(uuid[], uuid) to authenticated;

-- 4. record_delivery_order
create or replace function public.record_delivery_order(
  p_file_id uuid,
  p_number text,
  p_received_on date
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_status public.file_status;
  v_stage public.stage_key;
begin
  if not (select private.has_permission('files.update')) then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  if not (select private.can_see_file(p_file_id)) then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;

  if p_number is null or trim(p_number) = '' then
    raise exception using errcode = 'P0001', message = 'number_required';
  end if;

  if p_received_on is null then
    raise exception using errcode = 'P0001', message = 'date_required';
  end if;

  v_firm_id := (select private.current_firm_id());

  select status, stage into v_status, v_stage
  from public.shipping_files
  where id = p_file_id
    and firm_id = v_firm_id
  for update;

  if v_status != 'open' then
    raise exception using errcode = 'P0001', message = 'file_not_open';
  end if;

  -- Record delivery order details
  update public.shipping_files
  set delivery_order_no = trim(p_number),
      delivery_order_received_on = p_received_on,
      updated_at = now()
  where id = p_file_id;

  -- Auto-advance stage to declaration if currently before declaration
  if v_stage in ('pre_domiciliation', 'shipment', 'arrival', 'delivery_order') then
    update public.shipping_files
    set stage = 'declaration',
        updated_at = now()
    where id = p_file_id;

    insert into public.file_stage_history (
      firm_id,
      file_id,
      from_stage,
      to_stage,
      changed_by,
      note
    ) values (
      v_firm_id,
      p_file_id,
      v_stage,
      'declaration',
      auth.uid(),
      'Delivery order received'
    );
  end if;
end;
$$;

revoke execute on function public.record_delivery_order(uuid, text, date) from public, anon;
grant execute on function public.record_delivery_order(uuid, text, date) to authenticated;

-- 5. record_channel_result
create or replace function public.record_channel_result(
  p_file_id uuid,
  p_channel public.customs_channel,
  p_inspection_on date default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_status public.file_status;
  v_stage public.stage_key;
  v_decl_status public.declaration_status;
  v_target_stage public.stage_key;
  v_note text;
begin
  if not (select private.has_permission('files.change_stage')) then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  if not (select private.can_see_file(p_file_id)) then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;

  if p_channel is null then
    raise exception using errcode = 'P0001', message = 'channel_required';
  end if;

  v_firm_id := (select private.current_firm_id());

  select status, stage, declaration_status
  into v_status, v_stage, v_decl_status
  from public.shipping_files
  where id = p_file_id
    and firm_id = v_firm_id
  for update;

  if v_status != 'open' then
    raise exception using errcode = 'P0001', message = 'file_not_open';
  end if;

  if v_decl_status != 'lodged' then
    raise exception using errcode = 'P0001', message = 'declaration_not_lodged';
  end if;

  update public.shipping_files
  set customs_channel = p_channel,
      channel_recorded_on = private.today_dz(),
      inspection_on = coalesce(p_inspection_on, inspection_on),
      updated_at = now()
  where id = p_file_id;

  -- Auto-advance stage based on channel
  if p_channel = 'green' then
    v_target_stage := 'duties';
    v_note := 'Green channel';
  else
    v_target_stage := 'inspection';
    v_note := 'Customs channel: ' || p_channel::text;
  end if;

  -- Only advance if target stage is ahead of current stage
  if v_target_stage > v_stage then
    update public.shipping_files
    set stage = v_target_stage,
        updated_at = now()
    where id = p_file_id;

    insert into public.file_stage_history (
      firm_id,
      file_id,
      from_stage,
      to_stage,
      changed_by,
      note
    ) values (
      v_firm_id,
      p_file_id,
      v_stage,
      v_target_stage,
      auth.uid(),
      v_note
    );
  end if;
end;
$$;

revoke execute on function public.record_channel_result(uuid, public.customs_channel, date) from public, anon;
grant execute on function public.record_channel_result(uuid, public.customs_channel, date) to authenticated;

-- 6. close_file
create or replace function public.close_file(
  p_file_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_status public.file_status;
  v_stage public.stage_key;
begin
  if not (select private.has_permission('files.close')) then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  if not (select private.can_see_file(p_file_id)) then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;

  v_firm_id := (select private.current_firm_id());

  select status, stage into v_status, v_stage
  from public.shipping_files
  where id = p_file_id
    and firm_id = v_firm_id
  for update;

  if v_status != 'open' then
    raise exception using errcode = 'P0001', message = 'file_not_open';
  end if;

  if v_stage != 'delivery_invoicing' then
    raise exception using errcode = 'P0001', message = 'file_not_closable';
  end if;

  update public.shipping_files
  set status = 'closed',
      closed_at = now(),
      updated_at = now()
  where id = p_file_id;
end;
$$;

revoke execute on function public.close_file(uuid) from public, anon;
grant execute on function public.close_file(uuid) to authenticated;

-- 7. cancel_file
create or replace function public.cancel_file(
  p_file_id uuid,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_status public.file_status;
begin
  if not (select private.has_permission('files.cancel')) then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  if not (select private.can_see_file(p_file_id)) then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;

  if p_reason is null or trim(p_reason) = '' then
    raise exception using errcode = 'P0001', message = 'reason_required';
  end if;

  v_firm_id := (select private.current_firm_id());

  select status into v_status
  from public.shipping_files
  where id = p_file_id
    and firm_id = v_firm_id
  for update;

  if v_status != 'open' then
    raise exception using errcode = 'P0001', message = 'file_not_open';
  end if;

  update public.shipping_files
  set status = 'cancelled',
      cancelled_at = now(),
      cancel_reason = trim(p_reason),
      updated_at = now()
  where id = p_file_id;
end;
$$;

revoke execute on function public.cancel_file(uuid, text) from public, anon;
grant execute on function public.cancel_file(uuid, text) to authenticated;

-- 8. start_declaration
create or replace function public.start_declaration(
  p_file_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_status public.file_status;
  v_decl_status public.declaration_status;
begin
  if not (select private.has_permission('declarations.prepare')) then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  if not (select private.rule_bool('undeclared_may_prepare')) then
    if not (select private.can_sign()) then
      raise exception using errcode = 'P0001', message = 'cannot_sign';
    end if;
  end if;

  if not (select private.can_see_file(p_file_id)) then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;

  v_firm_id := (select private.current_firm_id());

  select status, declaration_status
  into v_status, v_decl_status
  from public.shipping_files
  where id = p_file_id
    and firm_id = v_firm_id
  for update;

  if v_status != 'open' then
    raise exception using errcode = 'P0001', message = 'file_not_open';
  end if;

  if v_decl_status = 'lodged' then
    raise exception using errcode = 'P0001', message = 'declaration_not_ready';
  end if;

  update public.shipping_files
  set declaration_status = 'in_preparation',
      updated_at = now()
  where id = p_file_id;
end;
$$;

revoke execute on function public.start_declaration(uuid) from public, anon;
grant execute on function public.start_declaration(uuid) to authenticated;

-- 9. mark_ready_to_lodge
create or replace function public.mark_ready_to_lodge(
  p_file_id uuid,
  p_confirm_incomplete boolean default false,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_status public.file_status;
  v_decl_status public.declaration_status;
  v_incomplete boolean;
begin
  if not (select private.has_permission('declarations.prepare')) then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  if not (select private.rule_bool('undeclared_may_prepare')) then
    if not (select private.can_sign()) then
      raise exception using errcode = 'P0001', message = 'cannot_sign';
    end if;
  end if;

  if not (select private.can_see_file(p_file_id)) then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;

  v_firm_id := (select private.current_firm_id());

  select status, declaration_status
  into v_status, v_decl_status
  from public.shipping_files
  where id = p_file_id
    and firm_id = v_firm_id
  for update;

  if v_status != 'open' then
    raise exception using errcode = 'P0001', message = 'file_not_open';
  end if;

  if v_decl_status = 'lodged' then
    raise exception using errcode = 'P0001', message = 'declaration_not_ready';
  end if;

  -- Check if required documents are missing, pending, or rejected in file_checklist
  select exists (
    select 1
    from public.file_checklist fc
    where fc.file_id = p_file_id
      and fc.status != 'verified'
  ) into v_incomplete;

  if v_incomplete and not coalesce(p_confirm_incomplete, false) then
    raise exception using errcode = 'P0001', message = 'checklist_incomplete';
  end if;

  if v_incomplete and coalesce(p_confirm_incomplete, false) then
    if p_reason is null or length(trim(p_reason)) < 10 then
      raise exception using errcode = 'P0001', message = 'reason_required';
    end if;

    insert into public.file_notes (
      firm_id,
      file_id,
      body,
      created_by
    ) values (
      v_firm_id,
      p_file_id,
      trim(p_reason),
      auth.uid()
    );
  end if;

  update public.shipping_files
  set declaration_status = 'ready_to_lodge',
      updated_at = now()
  where id = p_file_id;
end;
$$;

revoke execute on function public.mark_ready_to_lodge(uuid, boolean, text) from public, anon;
grant execute on function public.mark_ready_to_lodge(uuid, boolean, text) to authenticated;

-- 10. mark_declaration_lodged
create or replace function public.mark_declaration_lodged(
  p_file_id uuid,
  p_declaration_no text,
  p_lodged_on date
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_status public.file_status;
  v_decl_status public.declaration_status;
  v_stage public.stage_key;
  v_do_received_on date;
  v_do_no text;
  v_bad_required boolean;
  v_bad_from date;
  v_clean_decl_no text;
begin
  if not (select private.has_permission('declarations.sign')) then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  if not (select private.can_sign()) then
    raise exception using errcode = 'P0001', message = 'cannot_sign';
  end if;

  if not (select private.can_see_file(p_file_id)) then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;

  v_clean_decl_no := trim(p_declaration_no);
  if v_clean_decl_no is null or length(v_clean_decl_no) < 3 or length(v_clean_decl_no) > 30 then
    raise exception using errcode = 'P0001', message = 'declaration_no_invalid';
  end if;

  if p_lodged_on is null or p_lodged_on > (select private.today_dz()) then
    raise exception using errcode = 'P0001', message = 'lodged_on_invalid';
  end if;

  v_firm_id := (select private.current_firm_id());

  select status, stage, declaration_status, delivery_order_no, delivery_order_received_on
  into v_status, v_stage, v_decl_status, v_do_no, v_do_received_on
  from public.shipping_files
  where id = p_file_id
    and firm_id = v_firm_id
  for update;

  if v_status != 'open' then
    raise exception using errcode = 'P0001', message = 'file_not_open';
  end if;

  if v_decl_status != 'ready_to_lodge' then
    raise exception using errcode = 'P0001', message = 'declaration_not_ready';
  end if;

  -- While bad_required_before_declaration is on and lodging date >= bad_required_from, delivery order must be recorded
  v_bad_required := coalesce((select private.rule_bool('bad_required_before_declaration')), false);
  v_bad_from := (select private.rule_date('bad_required_from'));

  if v_bad_required and (v_bad_from is null or p_lodged_on >= v_bad_from) then
    if v_do_no is null or trim(v_do_no) = '' or v_do_received_on is null then
      raise exception using errcode = 'P0001', message = 'bad_required';
    end if;
  end if;

  -- Update declaration status, number, date, person
  update public.shipping_files
  set declaration_status = 'lodged',
      declaration_no = v_clean_decl_no,
      declaration_lodged_on = p_lodged_on,
      declaration_lodged_by = auth.uid(),
      updated_at = now()
  where id = p_file_id;

  -- Move stage to declaration if currently before declaration
  if v_stage in ('pre_domiciliation', 'shipment', 'arrival', 'delivery_order') then
    update public.shipping_files
    set stage = 'declaration',
        updated_at = now()
    where id = p_file_id;

    insert into public.file_stage_history (
      firm_id,
      file_id,
      from_stage,
      to_stage,
      changed_by,
      note
    ) values (
      v_firm_id,
      p_file_id,
      v_stage,
      'declaration',
      auth.uid(),
      'Declaration lodged: ' || v_clean_decl_no
    );
  end if;
end;
$$;

revoke execute on function public.mark_declaration_lodged(uuid, text, date) from public, anon;
grant execute on function public.mark_declaration_lodged(uuid, text, date) to authenticated;

-- ==========================================
-- File: 014_functions_documents_misc.sql
-- ==========================================

-- =============================================================================
-- 014_functions_documents_misc.sql
-- Transit DZ — Document Versioning, Verification, Rejection, Access Logging, Notifications
-- Prerequisites: 000-011.sql
-- Safe to run more than once.
-- =============================================================================

-- 1. register_document_version
create or replace function public.register_document_version(
  p_client_id uuid,
  p_file_id uuid,
  p_document_type_id uuid,
  p_title text,
  p_storage_path text,
  p_original_name text,
  p_mime_type text,
  p_size_bytes bigint,
  p_document_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_doc_id uuid;
  v_version_id uuid;
  v_version_no integer;
  v_file_status public.file_status;
begin
  -- Check permission
  if not (select private.has_permission('documents.upload')) then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  v_firm_id := (select private.current_firm_id());
  if v_firm_id is null then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  -- Client-scoped documents also require clients.write
  if p_file_id is null then
    if not (select private.has_permission('clients.write')) then
      raise exception using errcode = '42501', message = 'forbidden';
    end if;

    -- Validate client exists in firm
    if not exists (
      select 1 from public.clients c
      where c.id = p_client_id and c.firm_id = v_firm_id
    ) then
      raise exception using errcode = 'P0002', message = 'not_found';
    end if;
  else
    -- File-scoped document: validate file visibility and state
    if not (select private.can_see_file(p_file_id)) then
      raise exception using errcode = '42501', message = 'forbidden';
    end if;

    select status into v_file_status
    from public.shipping_files
    where id = p_file_id and firm_id = v_firm_id;

    if v_file_status is null then
      raise exception using errcode = 'P0002', message = 'not_found';
    end if;

    if v_file_status != 'open' then
      raise exception using errcode = 'P0001', message = 'file_not_open';
    end if;
  end if;

  -- Validate storage path prefix: must start with {firm_id}/
  if not (p_storage_path like (v_firm_id::text || '/%')) then
    raise exception using errcode = 'P0001', message = 'invalid_storage_path';
  end if;

  -- If updating an existing document
  if p_document_id is not null then
    select id into v_doc_id
    from public.documents
    where id = p_document_id
      and firm_id = v_firm_id
      and deleted_at is null;

    if v_doc_id is null then
      raise exception using errcode = 'P0002', message = 'not_found';
    end if;

    -- Compute next version number
    select coalesce(max(version_no), 0) + 1 into v_version_no
    from public.document_versions
    where document_id = v_doc_id;

    -- Insert new version
    insert into public.document_versions (
      firm_id,
      document_id,
      version_no,
      storage_path,
      original_name,
      mime_type,
      size_bytes,
      status,
      uploaded_by,
      uploaded_at
    )
    values (
      v_firm_id,
      v_doc_id,
      v_version_no,
      p_storage_path,
      p_original_name,
      p_mime_type,
      p_size_bytes,
      'pending',
      auth.uid(),
      now()
    )
    returning id into v_version_id;

    -- Update current version on document
    update public.documents
    set current_version_id = v_version_id,
        updated_at = now()
    where id = v_doc_id;

  else
    -- Creating a new document
    v_version_no := 1;

    insert into public.documents (
      firm_id,
      client_id,
      file_id,
      document_type_id,
      title,
      created_by
    )
    values (
      v_firm_id,
      p_client_id,
      p_file_id,
      p_document_type_id,
      p_title,
      auth.uid()
    )
    returning id into v_doc_id;

    insert into public.document_versions (
      firm_id,
      document_id,
      version_no,
      storage_path,
      original_name,
      mime_type,
      size_bytes,
      status,
      uploaded_by,
      uploaded_at
    )
    values (
      v_firm_id,
      v_doc_id,
      v_version_no,
      p_storage_path,
      p_original_name,
      p_mime_type,
      p_size_bytes,
      'pending',
      auth.uid(),
      now()
    )
    returning id into v_version_id;

    update public.documents
    set current_version_id = v_version_id,
        updated_at = now()
    where id = v_doc_id;
  end if;

  return jsonb_build_object(
    'document_id', v_doc_id,
    'version_id', v_version_id,
    'version_no', v_version_no
  );
end;
$$;

revoke execute on function public.register_document_version(uuid, uuid, uuid, text, text, text, text, bigint, uuid) from public, anon;
grant execute on function public.register_document_version(uuid, uuid, uuid, text, text, text, text, bigint, uuid) to authenticated;

-- 2. verify_document
create or replace function public.verify_document(
  p_version_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_doc record;
  v_file_status public.file_status;
begin
  if not (select private.has_permission('documents.verify')) then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  v_firm_id := (select private.current_firm_id());
  if v_firm_id is null then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  -- Load document and version
  select
    dv.id as version_id,
    dv.document_id,
    d.firm_id,
    d.file_id,
    d.client_id,
    d.current_version_id,
    d.deleted_at
  into v_doc
  from public.document_versions dv
  join public.documents d on d.id = dv.document_id
  where dv.id = p_version_id and d.firm_id = v_firm_id;

  if v_doc is null or v_doc.deleted_at is not null then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;

  -- Check visibility
  if v_doc.file_id is not null then
    if not (select private.can_see_file(v_doc.file_id)) then
      raise exception using errcode = '42501', message = 'forbidden';
    end if;

    select status into v_file_status
    from public.shipping_files
    where id = v_doc.file_id;

    if v_file_status != 'open' then
      raise exception using errcode = 'P0001', message = 'file_not_open';
    end if;
  else
    if not (select private.has_permission('clients.read')) then
      raise exception using errcode = '42501', message = 'forbidden';
    end if;
  end if;

  -- Check only current version can be verified
  if v_doc.current_version_id != p_version_id then
    raise exception using errcode = 'P0001', message = 'not_current_version';
  end if;

  -- Update status to verified
  update public.document_versions
  set status = 'verified',
      verified_by = auth.uid(),
      verified_at = now(),
      updated_at = now()
  where id = p_version_id;

  return jsonb_build_object('success', true);
end;
$$;

revoke execute on function public.verify_document(uuid) from public, anon;
grant execute on function public.verify_document(uuid) to authenticated;

-- 3. reject_document
create or replace function public.reject_document(
  p_version_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_doc record;
  v_file_status public.file_status;
  v_clean_reason text;
begin
  if not (select private.has_permission('documents.verify')) then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  v_clean_reason := trim(coalesce(p_reason, ''));
  if length(v_clean_reason) < 5 then
    raise exception using errcode = 'P0001', message = 'reason_required';
  end if;

  v_firm_id := (select private.current_firm_id());
  if v_firm_id is null then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  -- Load document and version
  select
    dv.id as version_id,
    dv.document_id,
    dv.uploaded_by,
    d.firm_id,
    d.file_id,
    d.client_id,
    d.current_version_id,
    d.deleted_at
  into v_doc
  from public.document_versions dv
  join public.documents d on d.id = dv.document_id
  where dv.id = p_version_id and d.firm_id = v_firm_id;

  if v_doc is null or v_doc.deleted_at is not null then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;

  -- Check visibility
  if v_doc.file_id is not null then
    if not (select private.can_see_file(v_doc.file_id)) then
      raise exception using errcode = '42501', message = 'forbidden';
    end if;

    select status into v_file_status
    from public.shipping_files
    where id = v_doc.file_id;

    if v_file_status != 'open' then
      raise exception using errcode = 'P0001', message = 'file_not_open';
    end if;
  else
    if not (select private.has_permission('clients.read')) then
      raise exception using errcode = '42501', message = 'forbidden';
    end if;
  end if;

  -- Check only current version can be rejected
  if v_doc.current_version_id != p_version_id then
    raise exception using errcode = 'P0001', message = 'not_current_version';
  end if;

  -- Update status to rejected
  update public.document_versions
  set status = 'rejected',
      rejected_reason = v_clean_reason,
      verified_by = auth.uid(),
      verified_at = now(),
      updated_at = now()
  where id = p_version_id;

  -- Determine scope and notification metadata
  declare
    v_file_number text;
    v_client_name text;
    v_doc_type_name text;
    v_scope text;
  begin
    select dt.name into v_doc_type_name
    from public.documents d
    left join public.document_types dt on dt.id = d.document_type_id
    where d.id = v_doc.document_id;

    if v_doc.file_id is not null then
      v_scope := 'file';
      select sf.number into v_file_number
      from public.shipping_files sf
      where sf.id = v_doc.file_id;
    else
      v_scope := 'client';
      select c.name into v_client_name
      from public.clients c
      where c.id = v_doc.client_id;
    end if;

    -- Write notification for uploader
    if v_doc.uploaded_by is not null then
      insert into public.notifications (
        user_id,
        type,
        file_id,
        payload
      )
      values (
        v_doc.uploaded_by,
        'document_rejected',
        v_doc.file_id,
        jsonb_build_object(
          'scope', v_scope,
          'number', v_file_number,
          'client_id', v_doc.client_id,
          'client_name', v_client_name,
          'document_type_name', coalesce(v_doc_type_name, 'Document'),
          'document_id', v_doc.document_id,
          'version_id', p_version_id,
          'reason', v_clean_reason,
          'rejected_by', auth.uid()
        )
      );
    end if;
  end;

  return jsonb_build_object('success', true);
end;
$$;

revoke execute on function public.reject_document(uuid, text) from public, anon;
grant execute on function public.reject_document(uuid, text) to authenticated;

-- 4. delete_document
create or replace function public.delete_document(
  p_document_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_doc record;
  v_file_status public.file_status;
begin
  if not (select private.has_permission('documents.delete')) then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  v_firm_id := (select private.current_firm_id());
  if v_firm_id is null then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  select d.*
  into v_doc
  from public.documents d
  where d.id = p_document_id and d.firm_id = v_firm_id and d.deleted_at is null;

  if v_doc is null then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;

  if v_doc.file_id is not null then
    if not (select private.can_see_file(v_doc.file_id)) then
      raise exception using errcode = '42501', message = 'forbidden';
    end if;

    select status into v_file_status
    from public.shipping_files
    where id = v_doc.file_id;

    if v_file_status != 'open' then
      raise exception using errcode = 'P0001', message = 'file_not_open';
    end if;
  else
    if not (select private.has_permission('clients.write')) then
      raise exception using errcode = '42501', message = 'forbidden';
    end if;
  end if;

  -- Soft delete
  update public.documents
  set deleted_at = now(),
      updated_at = now()
  where id = p_document_id;

  return jsonb_build_object('success', true);
end;
$$;

revoke execute on function public.delete_document(uuid) from public, anon;
grant execute on function public.delete_document(uuid) to authenticated;

-- 5. log_access
create or replace function public.log_access(
  p_entity_type text,
  p_entity_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_file_id uuid := null;
begin
  v_firm_id := (select private.current_firm_id());
  if v_firm_id is null then
    return;
  end if;

  -- If entity is a document_version, try to resolve file_id for audit scoping
  if p_entity_type = 'document_versions' then
    select d.file_id into v_file_id
    from public.document_versions dv
    join public.documents d on d.id = dv.document_id
    where dv.id = p_entity_id;
  end if;

  insert into public.audit_log (
    firm_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    file_id,
    changes,
    created_at
  )
  values (
    v_firm_id,
    auth.uid(),
    'documents.download',
    p_entity_type,
    p_entity_id,
    v_file_id,
    '{}'::jsonb,
    now()
  );
end;
$$;

revoke execute on function public.log_access(text, uuid) from public, anon;
grant execute on function public.log_access(text, uuid) to authenticated;

-- 6. mark_notifications_read
create or replace function public.mark_notifications_read(
  p_ids uuid[] default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.notifications
  set read_at = now()
  where user_id = auth.uid()
    and (p_ids is null or id = any(p_ids))
    and read_at is null;
end;
$$;

revoke execute on function public.mark_notifications_read(uuid[]) from public, anon;
grant execute on function public.mark_notifications_read(uuid[]) to authenticated;

-- 7. search_global
create or replace function public.search_global(
  p_q text
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_norm text;
  v_files jsonb;
  v_clients jsonb;
begin
  v_norm := private.norm(p_q);
  if v_norm is null or trim(v_norm) = '' then
    return jsonb_build_object('files', '[]'::jsonb, 'clients', '[]'::jsonb);
  end if;

  -- 8 files matching search_text
  select coalesce(jsonb_agg(f_row), '[]'::jsonb)
  into v_files
  from (
    select
      sf.id,
      sf.number,
      c.name as client_name,
      sf.goods_description
    from public.shipping_files sf
    join public.clients c on c.id = sf.client_id
    where sf.search_text ilike ('%' || v_norm || '%')
    order by sf.updated_at desc
    limit 8
  ) f_row;

  -- 8 clients matching search_text
  select coalesce(jsonb_agg(c_row), '[]'::jsonb)
  into v_clients
  from (
    select
      c.id,
      c.name,
      c.nif
    from public.clients c
    where c.search_text ilike ('%' || v_norm || '%')
      and c.archived_at is null
    order by c.name asc
    limit 8
  ) c_row;

  return jsonb_build_object(
    'files', v_files,
    'clients', v_clients
  );
end;
$$;

revoke execute on function public.search_global(text) from public, anon;
grant execute on function public.search_global(text) to authenticated;

-- ==========================================
-- File: 015_storage.sql
-- ==========================================

-- =============================================================================
-- 015_storage.sql
-- Transit DZ — Documents Storage Bucket and Storage Access Policies
-- Prerequisites: 000-014.sql
-- Safe to run more than once.
-- =============================================================================

-- 1. Create documents bucket if not exists
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents',
  'documents',
  false,
  20971520, -- 20 MB in bytes
  array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = 20971520,
  allowed_mime_types = array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ];

-- 2. Storage Policies on storage.objects

-- Allow authenticated users to upload to documents bucket scoped by their firm_id
drop policy if exists "documents_bucket_insert" on storage.objects;
create policy "documents_bucket_insert"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'documents'
  and (storage.foldername(name))[1] = (select private.current_firm_id())::text
  and (select private.has_permission('documents.upload'))
);

-- Allow authenticated users to read documents they are authorized to see
drop policy if exists "documents_bucket_select" on storage.objects;
create policy "documents_bucket_select"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'documents'
  and exists (
    select 1
    from public.document_versions dv
    join public.documents d on d.id = dv.document_id
    where dv.storage_path = storage.objects.name
      and d.firm_id = (select private.current_firm_id())
      and (d.file_id is null or private.can_see_file(d.file_id))
      and (select private.has_permission('documents.read'))
  )
);

-- ==========================================
-- File: 090_demo_seed.sql
-- ==========================================

-- =============================================================================
-- 090_demo_seed.sql
-- Transit DZ — Demo Seed Data
-- Fictional dataset for local testing and product demonstration.
-- Attaches to the oldest created firm in the database.
-- Safe to run multiple times: skips cleanly if demo data is already present.
-- =============================================================================

do $$
declare
  v_firm_id uuid;
  v_owner_id uuid;
  v_declarant_id uuid;
  v_port_agent_id uuid;

  v_fam_gen uuid;
  v_fam_food uuid;
  v_fam_chem uuid;
  v_fam_it uuid;
  v_fam_auto uuid;

  v_c1 uuid;
  v_c2 uuid;
  v_c3 uuid;
  v_c4 uuid;
  v_c5 uuid;
  v_c6 uuid;

  v_f1 uuid;
  v_f2 uuid;
  v_f3 uuid;
  v_f4 uuid;
  v_f5 uuid;
  v_f6 uuid;
  v_f7 uuid;
  v_f8 uuid;
  v_f9 uuid;
  v_f10 uuid;
  v_f11 uuid;
  v_f12 uuid;
  v_f13 uuid;

  v_today date := private.today_dz();
  v_now timestamptz := now();
  v_year int := extract(year from v_today)::int;
begin
  -- 1. Locate oldest firm
  select id into v_firm_id
  from public.firms
  order by created_at asc
  limit 1;

  if v_firm_id is null then
    raise notice 'No firm found in database. Create a firm via the app onboarding, then re-run 090_demo_seed.sql.';
    return;
  end if;

  -- Skip if demo files already exist for this firm
  if exists (select 1 from public.shipping_files where firm_id = v_firm_id and number = 'DEMO-001') then
    raise notice 'Demo seed data already present for firm %. Skipping.', v_firm_id;
    return;
  end if;

  raise notice 'Seeding demo data into firm: %...', v_firm_id;

  -- 2. Pick members for realistic distribution
  select user_id into v_owner_id
  from public.memberships
  where firm_id = v_firm_id and status = 'active'
  order by joined_at asc
  limit 1;

  select user_id into v_declarant_id
  from public.memberships
  where firm_id = v_firm_id and status = 'active'
  order by joined_at asc
  offset 1 limit 1;
  if v_declarant_id is null then v_declarant_id := v_owner_id; end if;

  select user_id into v_port_agent_id
  from public.memberships
  where firm_id = v_firm_id and status = 'active'
  order by joined_at asc
  offset 2 limit 1;
  if v_port_agent_id is null then v_port_agent_id := v_owner_id; end if;

  -- 3. Resolve product families
  select id into v_fam_gen  from public.product_families where firm_id = v_firm_id and name = 'Marchandises générales et pièces' limit 1;
  select id into v_fam_food from public.product_families where firm_id = v_firm_id and name = 'Produits alimentaires et agricoles' limit 1;
  select id into v_fam_chem from public.product_families where firm_id = v_firm_id and name = 'Produits chimiques et cosmétiques' limit 1;
  select id into v_fam_it   from public.product_families where firm_id = v_firm_id and name = 'Matériel informatique et télécoms' limit 1;
  select id into v_fam_auto from public.product_families where firm_id = v_firm_id and name = 'Véhicules et engins roulants' limit 1;

  if v_fam_gen is null then
    select id into v_fam_gen from public.product_families where firm_id = v_firm_id limit 1;
  end if;
  if v_fam_food is null then v_fam_food := v_fam_gen; end if;
  if v_fam_chem is null then v_fam_chem := v_fam_gen; end if;
  if v_fam_it is null   then v_fam_it   := v_fam_gen; end if;
  if v_fam_auto is null then v_fam_auto := v_fam_gen; end if;

  -- 4. Insert 6 Fictional Algerian Importer Clients
  insert into public.clients (
    firm_id, name, legal_form, trade_register_no, nif, nis, tax_article,
    address, city, wilaya, phone, email, bank_name, notes
  ) values
    (v_firm_id, 'SARL Méditerranée Import-Export', 'SARL', '16/00-0987654B24', '002416098765432', '0024160987654321', '16010023456',
     '14 Zone Industrielle Oued Smar', 'Alger', 'Alger', '+213 21 51 00 11', 'contact@medimport-dz.com', 'BEA Agence Rouiba', 'Client régulier conteneurs complets FCL'),
    (v_firm_id, 'EURL Atlas Agro-Alimentaire', 'EURL', '31/00-0123456A23', '002331012345678', '0023310123456789', '31020034567',
     'Port de Pêche et de Commerce', 'Oran', 'Oran', '+213 41 33 22 11', 'direction@atlas-agro.dz', 'BNA Agence Oran Port', 'Denrées périssables, contrôles vétérinaires prioritaires'),
    (v_firm_id, 'SPA Maghreb Équipements Industriels', 'SPA', '23/00-0765432B22', '002223076543210', '0022230765432101', '23010045678',
     'Route de Berrahal Km 4', 'Annaba', 'Annaba', '+213 38 86 54 32', 'transit@maghreb-equip.com', 'CPA Agence Annaba', 'Pièces lourdes et lignes de production mécanique'),
    (v_firm_id, 'SARL Numidia High-Tech Distribution', 'SARL', '25/00-0456789B25', '002525045678901', '0025250456789012', '25010056789',
     'Cité Zouaghi Ain El Bey', 'Constantine', 'Constantine', '+213 31 66 77 88', 'logistique@numidia-ht.dz', 'AGB Agence Constantine', 'Composants électroniques, autorisations ARPCE requises'),
    (v_firm_id, 'EURL Sahel Textile & Confection', 'EURL', '19/00-0654321A24', '002419065432109', '0024190654321098', '19010067890',
     'Zone d Activités El Eulma', 'Sétif', 'Sétif', '+213 36 92 14 00', 'sahel.textile@gmail.com', 'BADR Agence El Eulma', 'Rouleaux de tissu et mercerie'),
    (v_firm_id, 'SPA Chélif Matériaux & Quincaillerie', 'SPA', '02/00-0321654B21', '002102032165432', '0021020321654323', '02010078901',
     'Boulevard de l ALN', 'Chlef', 'Chlef', '+213 27 77 40 50', 'import@chelif-materiaux.dz', 'BDL Agence Chlef', 'Quincaillerie industrielle et outillage')
  returning id into v_c1;

  -- Fetch client IDs
  select id into v_c1 from public.clients where firm_id = v_firm_id and name = 'SARL Méditerranée Import-Export';
  select id into v_c2 from public.clients where firm_id = v_firm_id and name = 'EURL Atlas Agro-Alimentaire';
  select id into v_c3 from public.clients where firm_id = v_firm_id and name = 'SPA Maghreb Équipements Industriels';
  select id into v_c4 from public.clients where firm_id = v_firm_id and name = 'SARL Numidia High-Tech Distribution';
  select id into v_c5 from public.clients where firm_id = v_firm_id and name = 'EURL Sahel Textile & Confection';
  select id into v_c6 from public.clients where firm_id = v_firm_id and name = 'SPA Chélif Matériaux & Quincaillerie';

  -- Client Contacts
  insert into public.client_contacts (client_id, firm_id, full_name, job_title, phone, email, is_primary) values
    (v_c1, v_firm_id, 'Karim Benali', 'Directeur Logistique', '+213 550 12 34 56', 'k.benali@medimport-dz.com', true),
    (v_c1, v_firm_id, 'Amina Mansouri', 'Responsable Achats', '+213 560 98 76 54', 'a.mansouri@medimport-dz.com', false),
    (v_c2, v_firm_id, 'Sofiane Bouzid', 'Gérant', '+213 555 22 33 44', 's.bouzid@atlas-agro.dz', true),
    (v_c3, v_firm_id, 'Rachid Khelifi', 'Chef Département Transit', '+213 661 40 50 60', 'r.khelifi@maghreb-equip.com', true),
    (v_c4, v_firm_id, 'Yacine Merad', 'Responsable Homologations', '+213 770 11 22 33', 'y.merad@numidia-ht.dz', true),
    (v_c5, v_firm_id, 'Nadia Belkacem', 'Responsable Import', '+213 558 77 88 99', 'n.belkacem@sahel-textile.dz', true),
    (v_c6, v_firm_id, 'Hocine Cherif', 'Directeur Commercial', '+213 662 30 40 50', 'h.cherif@chelif-materiaux.dz', true);

  -- 5. Insert 13 Demo Files across all 9 Stages & Customs Channels
  -- File 1: pre_domiciliation
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-001', v_c1, v_fam_gen, 'Pièces détachées pour compresseurs industriels', 'CMD-2026-089',
    v_declarant_id, v_owner_id, 'open', 'pre_domiciliation', 'FOB', 'Italie', 'Gênes', 'Port d Alger',
    'DOM-2026-0412', 'BEA Agence Rouiba', 'INV-IT-9821', 45800.00, 'EUR'
  ) returning id into v_f1;

  -- File 2: shipment (in transit at sea)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, expected_arrival_on,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-002', v_c5, v_fam_gen, 'Tissus polyester et doublures en rouleaux', 'CMD-TEX-004',
    v_declarant_id, v_owner_id, 'open', 'shipment', 'CFR', 'Turquie', 'Istanbul (Ambarli)', 'Port d Alger',
    'MSCU9048123', 'MSC Mediterranean Shipping', 'MSC INES', v_today + 6,
    'DOM-2026-0388', 'BADR El Eulma', 'INV-TURK-451', 32400.00, 'USD'
  ) returning id into v_f2;

  -- File 3: arrival (vessel arrived today)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-003', v_c3, v_fam_gen, 'Pompes hydrauliques et vannes haute pression', 'PO-IND-2026',
    v_port_agent_id, v_owner_id, 'open', 'arrival', 'CIF', 'Allemagne', 'Hambourg', 'Port d Annaba',
    'HLCUHAM98231', 'Hapag-Lloyd', 'BERLIN EXPRESS', v_today,
    'DOM-2026-0291', 'CPA Annaba', 'DE-48192-2026', 118500.00, 'EUR'
  ) returning id into v_f3;

  -- File 4: delivery_order (waiting for BAD from shipping line)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-004', v_c6, v_fam_gen, 'Profilés aluminium et outillage de coupe', 'MAT-CHLEF-12',
    v_port_agent_id, v_owner_id, 'open', 'delivery_order', 'CFR', 'Espagne', 'Valence', 'Port de Mostaganem',
    'CMAU4819032', 'CMA CGM', 'CMA CGM LOIRE', v_today - 3,
    'DOM-2026-0315', 'BDL Chlef', 'ES-VAL-2026-9', 28900.00, 'EUR'
  ) returning id into v_f4;

  -- File 5: declaration (BAD recorded, preparation in progress)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    delivery_order_no, delivery_order_received_on,
    declaration_status, declaration_notes,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-005', v_c4, v_fam_it, 'Serveurs rack 2U et commutateurs réseau Gigabit', 'IT-NUM-2026-1',
    v_declarant_id, v_owner_id, 'open', 'declaration', 'FOB', 'Chine', 'Shanghai', 'Port d Alger',
    'COSCO994821', 'COSCO Shipping', 'COSCO PRIDE', v_today - 5,
    'BAD-COS-2026-441', v_today - 2,
    'in_preparation', 'Attente conformité certificat d homologation ARPCE',
    'DOM-2026-0182', 'AGB Constantine', 'CN-SH-9831', 84200.00, 'USD'
  ) returning id into v_f5;

  -- File 6: declaration (ready_to_lodge)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    delivery_order_no, delivery_order_received_on,
    declaration_status, declaration_notes,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-006', v_c1, v_fam_gen, 'Groupes électrogènes insonorisés 50kVA', 'CMD-2026-091',
    v_declarant_id, v_owner_id, 'open', 'declaration', 'CIF', 'France', 'Marseille', 'Port d Alger',
    'CMAU7782109', 'CMA CGM', 'CMA CGM MARSEILLE', v_today - 8,
    'BAD-CMA-2026-891', v_today - 4,
    'ready_to_lodge', 'Prêt pour validation et signature par déclarant habilité',
    'DOM-2026-0245', 'BEA Rouiba', 'FR-MARS-0084', 67500.00, 'EUR'
  ) returning id into v_f6;

  -- File 7: declaration (lodged in ALCES, waiting for customs channel assignment)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    delivery_order_no, delivery_order_received_on,
    declaration_status, declaration_no, declaration_lodged_on, declaration_lodged_by,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-007', v_c2, v_fam_food, 'Concentré de tomate et conserves végétales', 'AGRO-2026-B',
    v_declarant_id, v_owner_id, 'open', 'declaration', 'CFR', 'Italie', 'Salerne', 'Port d Oran',
    'MSCU4819876', 'MSC Mediterranean Shipping', 'MSC PALOMA', v_today - 7,
    'BAD-MSC-OR-112', v_today - 4,
    'lodged', '101/2026/04812', v_today - 1, v_owner_id,
    'DOM-2026-0391', 'BNA Oran Port', 'IT-SAL-8831', 52000.00, 'EUR'
  ) returning id into v_f7;

  -- File 8: inspection (Red Channel: physical inspection scheduled)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    delivery_order_no, delivery_order_received_on,
    declaration_status, declaration_no, declaration_lodged_on, declaration_lodged_by,
    customs_channel, channel_recorded_on, inspection_on, declaration_notes,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-008', v_c3, v_fam_chem, 'Résines synthétiques et réactifs pour laboratoire', 'CHEM-MAG-44',
    v_port_agent_id, v_owner_id, 'open', 'inspection', 'CIF', 'Belgique', 'Anvers', 'Port d Annaba',
    'MAEU9920145', 'Maersk Line', 'MAERSK MC-KINNEY', v_today - 12,
    'BAD-MAE-2026-092', v_today - 8,
    'lodged', '201/2026/01923', v_today - 6, v_owner_id,
    'red', v_today - 5, v_today + 1, 'Circuit rouge ALCES : visite physique conjointe douane et commerce extérieur programmée',
    'DOM-2026-0156', 'CPA Annaba', 'BE-ANV-4412', 91400.00, 'EUR'
  ) returning id into v_f8;

  -- File 9: inspection (Orange Channel: documentary check)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    delivery_order_no, delivery_order_received_on,
    declaration_status, declaration_no, declaration_lodged_on, declaration_lodged_by,
    customs_channel, channel_recorded_on, declaration_notes,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-009', v_c4, v_fam_it, 'Câbles fibre optique et accessoires de raccordement', 'NUM-FIBRE-09',
    v_declarant_id, v_owner_id, 'open', 'inspection', 'FOB', 'Chine', 'Ningbo', 'Port d Alger',
    'ONEU8810234', 'Ocean Network Express', 'ONE OLYMPUS', v_today - 10,
    'BAD-ONE-ALG-081', v_today - 6,
    'lodged', '101/2026/03984', v_today - 4, v_owner_id,
    'orange', v_today - 3, 'Circuit orange : vérification documentaire en cours auprès du service des valeurs',
    'DOM-2026-0278', 'AGB Constantine', 'CN-NB-7721', 44600.00, 'USD'
  ) returning id into v_f9;

  -- File 10: duties (Green Channel: clearance admitted, awaiting duties payment)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    delivery_order_no, delivery_order_received_on,
    declaration_status, declaration_no, declaration_lodged_on, declaration_lodged_by,
    customs_channel, channel_recorded_on,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-010', v_c6, v_fam_gen, 'Visserie et boulonnerie industrielle galvanisée', 'CMD-CHLEF-88',
    v_owner_id, v_owner_id, 'open', 'duties', 'CIF', 'Turquie', 'Mersin', 'Port d Alger',
    'ARKAS771923', 'Arkas Container Line', 'BERNARD A', v_today - 14,
    'BAD-ARK-2026-551', v_today - 10,
    'lodged', '101/2026/02871', v_today - 7, v_owner_id,
    'green', v_today - 6,
    'DOM-2026-0129', 'BDL Chlef', 'TR-MER-9912', 38200.00, 'EUR'
  ) returning id into v_f10;

  -- File 11: release (Duties settled, release BAE granted, removal pending)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    delivery_order_no, delivery_order_received_on,
    declaration_status, declaration_no, declaration_lodged_on, declaration_lodged_by,
    customs_channel, channel_recorded_on, duties_settled_on, released_on,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-011', v_c1, v_fam_gen, 'Moteurs électriques asynchrones triphasés', 'MED-MOT-002',
    v_port_agent_id, v_owner_id, 'open', 'release', 'FOB', 'Italie', 'Livourne', 'Port d Alger',
    'MSCU3329182', 'MSC Mediterranean Shipping', 'MSC LIRICA', v_today - 16,
    'BAD-MSC-ALG-992', v_today - 12,
    'lodged', '101/2026/01874', v_today - 9, v_owner_id,
    'green', v_today - 8, v_today - 5, v_today - 2,
    'DOM-2026-0094', 'BEA Rouiba', 'INV-LIV-0923', 61800.00, 'EUR'
  ) returning id into v_f11;

  -- File 12: delivery_invoicing (Goods removed, ready for final invoicing and close)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    delivery_order_no, delivery_order_received_on,
    declaration_status, declaration_no, declaration_lodged_on, declaration_lodged_by,
    customs_channel, channel_recorded_on, duties_settled_on, released_on, removed_on, delivered_on,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-012', v_c5, v_fam_gen, 'Fils à coudre industriels et accessoires textiles', 'TEX-SAHEL-88',
    v_declarant_id, v_owner_id, 'open', 'delivery_invoicing', 'CFR', 'Turquie', 'Izmir', 'Port d Alger',
    'TURK4419203', 'Turkon Line', 'LEYLA KALKAVAN', v_today - 22,
    'BAD-TUR-2026-118', v_today - 18,
    'lodged', '101/2026/00912', v_today - 15, v_owner_id,
    'green', v_today - 14, v_today - 11, v_today - 7, v_today - 4, v_today - 1,
    'DOM-2026-0041', 'BADR El Eulma', 'TR-IZM-4410', 27500.00, 'USD'
  ) returning id into v_f12;

  -- File 13: closed file (Historical archive)
  insert into public.shipping_files (
    firm_id, number, client_id, product_family_id, goods_description, client_reference,
    assigned_to, created_by, status, stage, closed_at,
    incoterm, origin_country, loading_port, discharge_port,
    bill_of_lading_no, shipping_line, vessel_name, arrived_on,
    delivery_order_no, delivery_order_received_on,
    declaration_status, declaration_no, declaration_lodged_on, declaration_lodged_by,
    customs_channel, channel_recorded_on, duties_settled_on, released_on, removed_on, delivered_on,
    domiciliation_ref, domiciliation_bank, invoice_no, invoice_amount, invoice_currency
  ) values (
    v_firm_id, 'DEMO-013', v_c2, v_fam_food, 'Arômes alimentaires et levures déshydratées', 'ATLAS-LEV-01',
    v_owner_id, v_owner_id, 'closed', 'delivery_invoicing', v_now - interval '3 days',
    'CIF', 'France', 'Le Havre', 'Port d Oran',
    'CMAU1129481', 'CMA CGM', 'CMA CGM JACQUES SAADE', v_today - 35,
    'BAD-CMA-OR-082', v_today - 30,
    'lodged', '201/2026/00481', v_today - 27, v_owner_id,
    'green', v_today - 26, v_today - 22, v_today - 18, v_today - 14, v_today - 10,
    'DOM-2026-0012', 'BNA Oran Port', 'FR-HAV-9941', 48900.00, 'EUR'
  ) returning id into v_f13;

  -- 6. Insert Shipping Containers
  insert into public.file_containers (firm_id, file_id, container_no, container_type, seal_no, weight_kg, notes) values
    (v_firm_id, v_f1, 'MSCU7821943', '20ft Standard Dry', 'SL-MSC-8921', 14200.00, 'Palettes filmées sous scellé d origine'),
    (v_firm_id, v_f2, 'MSCU9048123', '40ft High Cube', 'SL-MSC-4412', 22800.00, 'Chargement textile complet'),
    (v_firm_id, v_f3, 'HLCU5519284', '20ft Open Top', 'SL-HL-99120', 18500.00, 'Équipement lourd nécessitant élingues au déchargement'),
    (v_firm_id, v_f5, 'COSU8819234', '40ft High Cube', 'SL-COS-3312', 12600.00, 'Marchandises électroniques haute valeur'),
    (v_firm_id, v_f6, 'CMAU9921456', '40ft Standard Dry', 'SL-CMA-7712', 19400.00, 'Groupes électrogènes'),
    (v_firm_id, v_f7, 'MSCU4410293', '20ft Standard Dry', 'SL-MSC-1109', 24100.00, 'Conserves en cartons'),
    (v_firm_id, v_f8, 'MAEU3319204', '20ft Standard Dry', 'SL-MAE-8821', 16800.00, 'Fûts scellés matières chimiques classe 8'),
    (v_firm_id, v_f10, 'ARKU6619283', '20ft Standard Dry', 'SL-ARK-4491', 25500.00, 'Visserie caisses bois renforcées'),
    (v_firm_id, v_f11, 'MSCU1109283', '40ft Standard Dry', 'SL-MSC-5521', 21300.00, 'Moteurs électriques sur palettes'),
    (v_firm_id, v_f12, 'TURU7719203', '40ft High Cube', 'SL-TUR-9981', 17800.00, 'Bobines de fil');

  -- 7. Insert Ministry Authorisations
  insert into public.authorisations (
    firm_id, client_id, file_id, kind, issuing_body, reference, status,
    requested_on, obtained_on, expires_on, single_window_entered_on, notes
  ) values
    -- Expiring Soon (3 days left): trigger warning chip in UI
    (v_firm_id, v_c4, v_f5, 'Homologation équipements télécoms', 'ARPCE', 'ARPCE-HOM-2026-089', 'obtained',
     v_today - 30, v_today - 15, v_today + 3, v_today - 14,
     'Autorisation d homologation délivrée par l ARPCE. Renouvellement à anticiper.'),
    -- Expired (5 days ago): triggers overdue alert chip in UI
    (v_firm_id, v_c3, v_f8, 'Autorisation d importation produits chimiques dangereux', 'Ministère de l Industrie et des Mines', 'IND-CHIM-2025-994', 'obtained',
     v_today - 90, v_today - 60, v_today - 5, v_today - 58,
     'Attention : Certificat expiré avant apurement douanier complet.'),
    -- Valid (45 days left)
    (v_firm_id, v_c2, v_f7, 'Certificat sanitaire vétérinaire d importation', 'Ministère de l Agriculture (DDSV)', 'AGR-VET-2026-4412', 'obtained',
     v_today - 20, v_today - 10, v_today + 45, v_today - 9,
     'Conforme aux normes phytosanitaires et sanitaires algériennes.'),
    -- Client-level authorisation (to_request status)
    (v_firm_id, v_c1, null, 'Agrément distributeur matériel industriel', 'Ministère du Commerce', 'COM-REG-2026-11', 'to_request',
     null, null, null, null,
     'Dossier de renouvellement annuel de la carte d importateur');

  -- 8. Insert Operational Notes on Files
  insert into public.file_notes (firm_id, file_id, body, created_by, created_at) values
    (v_firm_id, v_f1, 'Pré-domiciliation validée par la banque. En attente de confirmation de départ du navire.', v_owner_id, v_now - interval '2 days'),
    (v_firm_id, v_f5, 'Certificat ARPCE enregistré sur le Guichet unique douanier. La déclaration peut être finalisée.', v_declarant_id, v_now - interval '1 day'),
    (v_firm_id, v_f8, 'Circuit ROUGE ALCES : convocation transmise au chef de visite. Rendez-vous fixé demain matin à 09h00 quai 21.', v_port_agent_id, v_now - interval '4 hours'),
    (v_firm_id, v_f11, 'BAE accordé par le service de visite. Les bons de sortie portuaire ont été remis au transporteur.', v_port_agent_id, v_now - interval '6 hours');

  raise notice 'Demo seed data completed successfully: 6 clients, 7 contacts, 13 files, 10 containers, 4 authorisations, 4 notes.';
end $$;

-- ==========================================
-- File: 091_seed_demurrage_containers.sql
-- ==========================================

-- =============================================================================
-- 091_seed_demurrage_containers.sql
-- Transit DZ — Seed Test Containers with Demurrage Scenarios
-- Attaches 4 realistic containers directly to the requested file ID:
-- 6be3a528-19b0-4e8f-8989-f5614d31d722 and assigns it to SARL DK TRANSIT
-- =============================================================================

DO $$
DECLARE
  v_dk_firm_id uuid;
  v_dk_user_id uuid;
  v_client_id uuid;
  v_fam_id uuid;
  v_target_id uuid := '6be3a528-19b0-4e8f-8989-f5614d31d722'::uuid;
BEGIN
  -- 1. Identifier le cabinet SARL DK TRANSIT
  SELECT id INTO v_dk_firm_id
  FROM public.firms
  WHERE name ILIKE '%DK TRANSIT%'
  LIMIT 1;

  IF v_dk_firm_id IS NULL THEN
    SELECT id INTO v_dk_firm_id FROM public.firms ORDER BY created_at DESC LIMIT 1;
  END IF;

  -- 2. Trouver l'utilisateur actif du cabinet
  SELECT user_id INTO v_dk_user_id
  FROM public.memberships
  WHERE firm_id = v_dk_firm_id AND status = 'active'
  LIMIT 1;

  -- 3. Famille de produits & Client rattachés à SARL DK TRANSIT
  SELECT id INTO v_fam_id FROM public.product_families WHERE firm_id = v_dk_firm_id LIMIT 1;
  IF v_fam_id IS NULL THEN
    INSERT INTO public.product_families (firm_id, name, description)
    VALUES (v_dk_firm_id, 'Marchandises générales et pièces', 'Famille standard import')
    RETURNING id INTO v_fam_id;
  END IF;

  SELECT id INTO v_client_id FROM public.clients WHERE firm_id = v_dk_firm_id LIMIT 1;
  IF v_client_id IS NULL THEN
    INSERT INTO public.clients (firm_id, name, legal_form, nif, city, phone)
    VALUES (v_dk_firm_id, 'SARL Méditerranée Import-Export', 'SARL', '002416098765432', 'Alger', '+213 550 12 34 56')
    RETURNING id INTO v_client_id;
  END IF;

  -- 4. Assigner ou créer exactement ce dossier 6be3a528-19b0-4e8f-8989-f5614d31d722 à SARL DK TRANSIT
  IF EXISTS (SELECT 1 FROM public.shipping_files WHERE id = v_target_id) THEN
    UPDATE public.shipping_files
    SET 
      firm_id = v_dk_firm_id,
      client_id = v_client_id,
      product_family_id = v_fam_id,
      assigned_to = v_dk_user_id,
      created_by = COALESCE(created_by, v_dk_user_id),
      arrived_on = CURRENT_DATE - INTERVAL '10 days',
      shipping_line = COALESCE(shipping_line, 'MSC Mediterranean Shipping'),
      status = 'open'
    WHERE id = v_target_id;
  ELSE
    INSERT INTO public.shipping_files (
      id, firm_id, number, client_id, product_family_id, goods_description,
      status, stage, shipping_line, arrived_on, assigned_to, created_by
    ) VALUES (
      v_target_id, v_dk_firm_id, 'DK-2026-001', v_client_id, v_fam_id, 'Pièces détachées industrielles & conteneurs',
      'open', 'arrival', 'MSC Mediterranean Shipping', CURRENT_DATE - INTERVAL '10 days',
      v_dk_user_id, v_dk_user_id
    );
  END IF;

  -- 5. Nettoyer et insérer les 4 conteneurs pour ce dossier précis
  DELETE FROM public.file_containers WHERE file_id = v_target_id;

  INSERT INTO public.file_containers (firm_id, file_id, container_no, container_type, seal_no, weight_kg, notes)
  VALUES 
    -- 🟢 1. En franchise (10j restants)
    (
      v_dk_firm_id, v_target_id, 'MSCU9876543', '40_HC', 'SL-DZ-4401', 26500,
      '{"freeTimeDays":20,"dailyRate":35,"currency":"USD","textNotes":"Marchandise générale, franchise 20j accordée par MSC"}'
    ),
    -- 🟠 2. Expire bientôt (2j restants -> alerte orange)
    (
      v_dk_firm_id, v_target_id, 'CMAU1122334', '40_DV', 'SL-DZ-8890', 21800,
      '{"freeTimeDays":12,"dailyRate":40,"currency":"EUR","textNotes":"Alerte expiration sous 48h - Priorité enlèvement"}'
    ),
    -- 🔴 3. En surestaries (+3j de retard @ 50 USD/j = $150 pénalité)
    (
      v_dk_firm_id, v_target_id, 'MEDU5544332', '20_DV', 'SL-DZ-9912', 14200,
      '{"freeTimeDays":7,"dailyRate":50,"currency":"USD","textNotes":"Surestaries actives - Retard dépotage client"}'
    ),
    -- ⚪ 4. Restitué vide
    (
      v_dk_firm_id, v_target_id, 'ARKU7788990', '40_HC', 'SL-DZ-3321', 24100,
      json_build_object(
        'freeTimeDays', 15,
        'returnedAt', to_char(CURRENT_DATE - INTERVAL '2 days', 'YYYY-MM-DD'),
        'dailyRate', 30,
        'currency', 'USD',
        'textNotes', 'Conteneur vide retourné au parc sous douane'
      )::text
    );
END $$;

-- 6. Vérification directe dans la grille Supabase
SELECT 
  f.id,
  f.number AS numero_dossier,
  f.status AS statut,
  firm.name AS cabinet,
  'http://localhost:3000/files/' || f.id AS url_exacte
FROM public.shipping_files f
JOIN public.firms firm ON firm.id = f.firm_id
WHERE f.id = '6be3a528-19b0-4e8f-8989-f5614d31d722';

-- ==========================================
-- File: 092_file_debours.sql
-- ==========================================

-- =============================================================================
-- 092_file_debours.sql
-- Transit DZ — Gestion des Débours & Facturation de Transit
-- (Frais engagés pour le compte du client : Douane, EPAL, Armateur, Scanner, etc.)
-- Safe to run more than once.
-- =============================================================================

-- 1. Table des débours (Out-of-pocket expenses)
create table if not exists public.file_debours (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms (id),
  file_id uuid not null references public.shipping_files (id) on delete cascade,
  category text not null, -- 'customs_duties', 'port_handling', 'shipping_agency', 'demurrage_detention', 'dry_port_storage', 'scanner_inspection', 'phytosanitary_conformity', 'transport_delivery', 'container_deposit', 'other_expense'
  description text not null,
  amount_dzd numeric(18,2) not null default 0,
  receipt_no text,
  paid_by text not null default 'agency', -- 'agency' (cabinet transitaire) ou 'client'
  paid_on date,
  status text not null default 'paid', -- 'pending', 'paid', 'reimbursed'
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.file_debours is 'Débours et frais engagés par le transitaire pour le compte du client';

-- 2. RLS & Permissions
alter table public.file_debours enable row level security;
grant select, insert, update, delete on public.file_debours to authenticated;
grant all on public.file_debours to service_role;

drop policy if exists "Users can view debours in their firm" on public.file_debours;
create policy "Users can view debours in their firm"
  on public.file_debours for select
  using (firm_id in (select firm_id from public.memberships where user_id = auth.uid() and status = 'active'));

drop policy if exists "Users can insert debours in their firm" on public.file_debours;
create policy "Users can insert debours in their firm"
  on public.file_debours for insert
  with check (firm_id in (select firm_id from public.memberships where user_id = auth.uid() and status = 'active'));

drop policy if exists "Users can update debours in their firm" on public.file_debours;
create policy "Users can update debours in their firm"
  on public.file_debours for update
  using (firm_id in (select firm_id from public.memberships where user_id = auth.uid() and status = 'active'));

drop policy if exists "Users can delete debours in their firm" on public.file_debours;
create policy "Users can delete debours in their firm"
  on public.file_debours for delete
  using (firm_id in (select firm_id from public.memberships where user_id = auth.uid() and status = 'active'));

-- 3. Indexes
create index if not exists file_debours_file_id_idx on public.file_debours (file_id);
create index if not exists file_debours_firm_id_idx on public.file_debours (firm_id);

-- 4. Seed realistic test debours for file 6be3a528-19b0-4e8f-8989-f5614d31d722 (SARL DK TRANSIT)
DO $$
DECLARE
  v_target_file_id uuid := '6be3a528-19b0-4e8f-8989-f5614d31d722'::uuid;
  v_firm_id uuid;
BEGIN
  SELECT firm_id INTO v_firm_id
  FROM public.shipping_files
  WHERE id = v_target_file_id;

  IF v_firm_id IS NOT NULL THEN
    -- Supprimer anciens débours de test pour éviter les doublons
    DELETE FROM public.file_debours WHERE file_id = v_target_file_id;

    -- 1. Quittance des douanes
    INSERT INTO public.file_debours (firm_id, file_id, category, description, amount_dzd, receipt_no, paid_by, paid_on, status, notes)
    VALUES (
      v_firm_id, v_target_file_id, 'customs_duties',
      'Quittance Trésor Public n° 4281/D10 (ALCES)',
      921040.00, 'QUIT-2026-04281', 'agency', CURRENT_DATE - INTERVAL '3 days', 'paid',
      'Droits de douane (30%), TVA (19%), CS (2%) et RID acquittés à la recette d''Alger Port'
    );

    -- 2. Aconage EPAL
    INSERT INTO public.file_debours (firm_id, file_id, category, description, amount_dzd, receipt_no, paid_by, paid_on, status, notes)
    VALUES (
      v_firm_id, v_target_file_id, 'port_handling',
      'Aconage & Manutention portuaire EPAL Port d''Alger',
      68500.00, 'EPAL-F-9082', 'agency', CURRENT_DATE - INTERVAL '5 days', 'paid',
      'Débarquement terre-plein 2 conteneurs 40ft'
    );

    -- 3. Frais compagnie maritime (BAD)
    INSERT INTO public.file_debours (firm_id, file_id, category, description, amount_dzd, receipt_no, paid_by, paid_on, status, notes)
    VALUES (
      v_firm_id, v_target_file_id, 'shipping_agency',
      'Frais d''agence & Échange B/L contre BAD (MSC Alger)',
      28000.00, 'MSC-DZ-2026-11', 'agency', CURRENT_DATE - INTERVAL '6 days', 'paid',
      'Frais de dossier et délivrance du Bon à délivrer'
    );

    -- 4. Prestation Scanner & Pont-Bascule
    INSERT INTO public.file_debours (firm_id, file_id, category, description, amount_dzd, receipt_no, paid_by, paid_on, status, notes)
    VALUES (
      v_firm_id, v_target_file_id, 'scanner_inspection',
      'Passage Scanner Douanier & Pesée pont-bascule',
      12500.00, 'SCN-ALCES-77', 'agency', CURRENT_DATE - INTERVAL '2 days', 'paid',
      'Circuit orange : contrôle non-intrusif scanner'
    );

    -- 5. Transport routier / traction
    INSERT INTO public.file_debours (firm_id, file_id, category, description, amount_dzd, receipt_no, paid_by, paid_on, status, notes)
    VALUES (
      v_firm_id, v_target_file_id, 'transport_delivery',
      'Transport routier 2 semi-remorques Alger Port -> Rouiba',
      70000.00, 'TR-8812', 'agency', CURRENT_DATE - INTERVAL '1 days', 'paid',
      'Livraison directe à l''usine du client'
    );
  END IF;
END $$;

-- ==========================================
-- File: 098_verify.sql
-- ==========================================

-- =============================================================================
-- 098_verify.sql
-- Transit DZ — Post-Deployment Verification Queries
-- Prerequisites: 000-090.sql
-- Purpose: Read-only verification queries asserting RLS posture, security policies,
-- table grants, reference row counts, anon access restrictions, storage bucket configuration,
-- and database views security.
-- Safe to run in any environment (production, staging, or local).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Query 1: Tables in public schema without Row-Level Security enabled
-- Expected result: 0 rows (every table in public MUST have RLS enabled)
-- -----------------------------------------------------------------------------
select
  c.relname as table_name
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
  and not c.relrowsecurity
order by table_name;


-- -----------------------------------------------------------------------------
-- Query 2: Tables in public schema with RLS enabled but no policies defined
-- Expected result: 1 row ('file_counters')
-- Rationale: 'file_counters' is an atomic per-firm counter accessed exclusively
-- by SECURITY DEFINER functions (such as create_file). Authenticated users have
-- no direct policy and cannot query it directly.
-- -----------------------------------------------------------------------------
select
  c.relname as table_name
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
  and c.relrowsecurity
  and not exists (
    select 1
    from pg_policy pol
    where pol.polrelid = c.oid
  )
order by table_name;


-- -----------------------------------------------------------------------------
-- Query 3: Tables in public schema that authenticated users cannot directly SELECT from
-- Expected result: 1 row ('file_counters')
-- -----------------------------------------------------------------------------
select
  c.relname as table_name
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
  and not has_table_privilege('authenticated', c.oid, 'SELECT')
order by table_name;


-- -----------------------------------------------------------------------------
-- Query 4: Reference counts for roles, permissions, and role_permissions matrix
-- Expected result:
--   roles_count = 6
--   permissions_count = 28
--   role_permissions_count = 85
-- -----------------------------------------------------------------------------
select
  (select count(*) from public.roles) as roles_count,
  (select count(*) from public.permissions) as permissions_count,
  (select count(*) from public.role_permissions) as role_permissions_count;


-- -----------------------------------------------------------------------------
-- Query 5: Functions in public schema callable by anon users
-- Expected result: 1 row ('get_invitation_preview')
-- Rationale: All RPCs have their execute revoked from anon and public except
-- get_invitation_preview, which allows anonymous invite recipients to preview
-- firm name and inviter name before registering.
-- -----------------------------------------------------------------------------
select
  p.proname as function_name,
  pg_get_function_identity_arguments(p.oid) as arguments
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and has_function_privilege('anon', p.oid, 'EXECUTE')
  and p.prokind in ('f', 'p')
order by function_name;


-- -----------------------------------------------------------------------------
-- Query 6: Storage bucket configuration in storage.buckets
-- Expected result: 1 row ('documents', public = false)
-- -----------------------------------------------------------------------------
select
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
from storage.buckets
where id = 'documents';


-- -----------------------------------------------------------------------------
-- Query 7: Active database views in public schema and security_invoker status
-- Expected result: 4 rows:
--   - file_checklist (security_invoker = true)
--   - file_deadlines (security_invoker = true)
--   - file_list (security_invoker = true)
--   - team_members (security_invoker = true)
-- -----------------------------------------------------------------------------
select
  c.relname as view_name,
  coalesce(
    (
      select bool_or(replace(opt, 'security_invoker=', '')::boolean)
      from unnest(c.reloptions) as opt
      where opt like 'security_invoker=%'
    ),
    false
  ) as security_invoker
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'v'
order by view_name;

