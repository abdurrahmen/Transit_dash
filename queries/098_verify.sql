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
