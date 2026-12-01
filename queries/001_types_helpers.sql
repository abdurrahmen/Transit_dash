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
