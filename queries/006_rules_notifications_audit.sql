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
