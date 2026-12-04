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
