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
