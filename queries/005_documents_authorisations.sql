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
