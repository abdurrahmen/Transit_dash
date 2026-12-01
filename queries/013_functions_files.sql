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

