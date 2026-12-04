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
