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
