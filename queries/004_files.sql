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
