-- =============================================================================
-- 012a_functions_context_firm.sql
-- Transit DZ — Context, Firm Creation, and Invitations Functions
-- Prerequisites: 000-011.sql
-- Safe to run more than once.
-- =============================================================================

-- Seed default business rules for a newly created firm
create or replace function private.seed_firm_defaults(p_firm_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.business_rules (firm_id, key, value) values
    (p_firm_id, 'declaration_window_days', '21'::jsonb),
    (p_firm_id, 'temporary_storage_days', '21'::jsonb),
    (p_firm_id, 'removal_after_release_days', '15'::jsonb),
    (p_firm_id, 'deadline_warning_days', '3'::jsonb),
    (p_firm_id, 'authorisation_warning_days', '15'::jsonb),
    (p_firm_id, 'delegate_notice_days', '8'::jsonb),
    (p_firm_id, 'bad_required_before_declaration', 'true'::jsonb),
    (p_firm_id, 'bad_required_from', '"2026-09-21"'::jsonb),
    (p_firm_id, 'undeclared_may_prepare', 'true'::jsonb),
    (p_firm_id, 'file_number_prefix', '"DT"'::jsonb)
  on conflict (firm_id, key) do nothing;

  -- Seed Product Families (Section 15.1)
  insert into public.product_families (firm_id, name) values
    (p_firm_id, 'Marchandises générales'),
    (p_firm_id, 'Produits alimentaires et agricoles'),
    (p_firm_id, 'Équipements et machines industriels'),
    (p_firm_id, 'Électronique et matériel électrique'),
    (p_firm_id, 'Véhicules et pièces détachées'),
    (p_firm_id, 'Produits chimiques et cosmétiques')
  on conflict (firm_id, name) do nothing;

  -- Seed Document Types (Section 15.1)
  insert into public.document_types (firm_id, name, scope, sort) values
    (p_firm_id, 'Connaissement', 'file', 1),
    (p_firm_id, 'Facture domiciliée', 'file', 2),
    (p_firm_id, 'Liste de colisage', 'file', 3),
    (p_firm_id, 'Certificat d''origine', 'file', 4),
    (p_firm_id, 'Déclaration de valeur', 'file', 5),
    (p_firm_id, 'Bon à délivrer', 'file', 6),
    (p_firm_id, 'Autorisation ou certificat', 'file', 7),
    (p_firm_id, 'Autre document', 'file', 8),
    (p_firm_id, 'Copie du registre de commerce', 'client', 9),
    (p_firm_id, 'Mandat', 'client', 10)
  on conflict (firm_id, name) do nothing;

  -- Seed Matrix: Universal required documents (R across all families)
  insert into public.product_family_documents (product_family_id, document_type_id, required)
  select pf.id, dt.id, true
  from public.product_families pf
  cross join public.document_types dt
  where pf.firm_id = p_firm_id
    and dt.firm_id = p_firm_id
    and dt.name in (
      'Connaissement',
      'Facture domiciliée',
      'Liste de colisage',
      'Certificat d''origine',
      'Déclaration de valeur',
      'Bon à délivrer',
      'Copie du registre de commerce',
      'Mandat'
    )
  on conflict (product_family_id, document_type_id) do nothing;

  -- Seed Matrix: 'Autre document' is optional (O across all families)
  insert into public.product_family_documents (product_family_id, document_type_id, required)
  select pf.id, dt.id, false
  from public.product_families pf
  cross join public.document_types dt
  where pf.firm_id = p_firm_id
    and dt.firm_id = p_firm_id
    and dt.name = 'Autre document'
  on conflict (product_family_id, document_type_id) do nothing;

  -- Seed Matrix: 'Autorisation ou certificat' is R for Food and Chemicals, O for others
  insert into public.product_family_documents (product_family_id, document_type_id, required)
  select pf.id, dt.id,
    case
      when pf.name in ('Produits alimentaires et agricoles', 'Produits chimiques et cosmétiques') then true
      else false
    end
  from public.product_families pf
  cross join public.document_types dt
  where pf.firm_id = p_firm_id
    and dt.firm_id = p_firm_id
    and dt.name = 'Autorisation ou certificat'
  on conflict (product_family_id, document_type_id) do nothing;
end;
$$;

-- Returns full context for the authenticated caller
create or replace function public.get_my_context()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile jsonb;
  v_membership record;
  v_firm jsonb := null;
  v_membership_json jsonb := null;
  v_roles text[] := array[]::text[];
  v_permissions text[] := array[]::text[];
  v_can_sign boolean := false;
  v_delegate jsonb := null;
  v_deactivated boolean := false;
begin
  if v_uid is null then
    return null;
  end if;

  -- 1. Profile
  select jsonb_build_object(
    'id', p.id,
    'full_name', p.full_name,
    'email', p.email,
    'phone', p.phone,
    'locale', p.locale
  ) into v_profile
  from public.profiles p
  where p.id = v_uid;

  -- 2. Membership
  select m.id, m.firm_id, m.status, f.name as firm_name
  into v_membership
  from public.memberships m
  join public.firms f on f.id = m.firm_id
  where m.user_id = v_uid
  limit 1;

  if v_membership.id is not null then
    if v_membership.status = 'active' then
      v_firm := jsonb_build_object('id', v_membership.firm_id, 'name', v_membership.firm_name);
      v_membership_json := jsonb_build_object('id', v_membership.id, 'status', v_membership.status);

      -- Roles
      select coalesce(array_agg(mr.role_key order by r.sort), array[]::text[])
      into v_roles
      from public.member_roles mr
      join public.roles r on r.key = mr.role_key
      where mr.membership_id = v_membership.id;

      -- Permissions
      select coalesce(array_agg(distinct rp.permission_key), array[]::text[])
      into v_permissions
      from public.member_roles mr
      join public.role_permissions rp on rp.role_key = mr.role_key
      where mr.membership_id = v_membership.id;

      -- Can Sign
      v_can_sign := private.membership_can_sign(v_membership.id);

      -- Delegate record
      select jsonb_build_object(
        'id', d.id,
        'kind', d.kind,
        'tasks', d.tasks,
        'customs_reference', d.customs_reference,
        'declared_on', d.declared_on,
        'cancelled_on', d.cancelled_on,
        'customs_notified_on', d.customs_notified_on
      ) into v_delegate
      from public.delegates d
      where d.membership_id = v_membership.id
        and d.cancelled_on is null
      limit 1;
    else
      v_deactivated := true;
      v_membership_json := jsonb_build_object('id', v_membership.id, 'status', v_membership.status);
    end if;
  end if;

  return jsonb_build_object(
    'user', jsonb_build_object('id', v_uid, 'email', (v_profile->>'email')),
    'profile', v_profile,
    'firm', v_firm,
    'membership', v_membership_json,
    'roles', v_roles,
    'permissions', v_permissions,
    'can_sign', v_can_sign,
    'delegate', v_delegate,
    'deactivated', v_deactivated
  );
end;
$$;

-- Create firm and assign caller as owner
create or replace function public.create_firm(
  p_name text,
  p_phone text default null,
  p_city text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_firm_id uuid;
  v_membership_id uuid;
begin
  if v_uid is null then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  -- Ensure profile exists
  if not exists (select 1 from public.profiles where id = v_uid) then
    insert into public.profiles (id, full_name, email, locale)
    values (v_uid, 'Broker', '', 'fr')
    on conflict (id) do nothing;
  end if;

  -- Ensure user does not already have a membership
  if exists (select 1 from public.memberships where user_id = v_uid) then
    raise exception using errcode = 'P0001', message = 'already_member';
  end if;

  -- Create firm
  insert into public.firms (name, phone, city)
  values (trim(p_name), trim(p_phone), trim(p_city))
  returning id into v_firm_id;

  -- Create membership
  insert into public.memberships (firm_id, user_id, status)
  values (v_firm_id, v_uid, 'active')
  returning id into v_membership_id;

  -- Assign owner role
  insert into public.member_roles (firm_id, membership_id, role_key)
  values (v_firm_id, v_membership_id, 'owner');

  -- Seed firm defaults
  perform private.seed_firm_defaults(v_firm_id);

  return v_firm_id;
end;
$$;

-- Create an invitation link
create or replace function public.create_invitation(
  p_role_keys text[],
  p_email text default null,
  p_expires_in_days integer default 7
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid := private.current_firm_id();
  v_uid uuid := auth.uid();
  v_invitation_id uuid;
  v_token text;
  v_token_hash text;
  v_days integer;
begin
  if not private.has_permission('members.invite') then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  if p_role_keys is null or cardinality(p_role_keys) = 0 then
    raise exception using errcode = 'P0001', message = 'no_roles';
  end if;

  -- Validate roles
  if exists (
    select 1 from unnest(p_role_keys) r
    where not exists (select 1 from public.roles where key = r)
  ) then
    raise exception using errcode = 'P0001', message = 'no_roles';
  end if;

  v_days := greatest(1, least(coalesce(p_expires_in_days, 7), 30));
  v_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  v_token_hash := encode(sha256(convert_to(v_token, 'UTF8')), 'hex');

  insert into public.invitations (
    firm_id,
    email,
    role_keys,
    token_hash,
    expires_at,
    created_by
  ) values (
    v_firm_id,
    nullif(trim(p_email), ''),
    p_role_keys,
    v_token_hash,
    now() + (v_days || ' days')::interval,
    v_uid
  )
  returning id into v_invitation_id;

  return jsonb_build_object(
    'id', v_invitation_id,
    'token', v_token
  );
end;
$$;

-- Revoke a pending invitation
create or replace function public.revoke_invitation(p_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid := private.current_firm_id();
begin
  if not private.has_permission('members.invite') then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  update public.invitations
  set status = 'revoked', updated_at = now()
  where id = p_invitation_id
    and firm_id = v_firm_id
    and status = 'pending';

  if not found then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;
end;
$$;

-- Public/Anon preview of an invitation token
create or replace function public.get_invitation_preview(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token_hash text;
  v_inv record;
begin
  if p_token is null or length(p_token) < 32 then
    return jsonb_build_object('status', 'invalid');
  end if;

  v_token_hash := encode(sha256(convert_to(p_token, 'UTF8')), 'hex');

  select i.id, i.firm_id, i.email, i.role_keys, i.status, i.expires_at, f.name as firm_name
  into v_inv
  from public.invitations i
  join public.firms f on f.id = i.firm_id
  where i.token_hash = v_token_hash;

  if v_inv.id is null then
    return jsonb_build_object('status', 'invalid');
  end if;

  if v_inv.status = 'revoked' then
    return jsonb_build_object('status', 'revoked', 'firm_name', v_inv.firm_name);
  elsif v_inv.status = 'accepted' then
    return jsonb_build_object('status', 'used', 'firm_name', v_inv.firm_name);
  elsif v_inv.expires_at < now() then
    return jsonb_build_object('status', 'expired', 'firm_name', v_inv.firm_name);
  end if;

  return jsonb_build_object(
    'status', 'pending',
    'firm_name', v_inv.firm_name,
    'role_keys', v_inv.role_keys,
    'email_required', (v_inv.email is not null),
    'expires_at', v_inv.expires_at
  );
end;
$$;

-- Accept an invitation as the signed-in user
create or replace function public.accept_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_token_hash text;
  v_inv record;
  v_caller_email text;
  v_membership_id uuid;
begin
  if v_uid is null then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  -- Caller must not already have a firm membership
  if exists (select 1 from public.memberships where user_id = v_uid) then
    raise exception using errcode = 'P0001', message = 'already_member';
  end if;

  v_token_hash := encode(sha256(convert_to(p_token, 'UTF8')), 'hex');

  select i.*
  into v_inv
  from public.invitations i
  where i.token_hash = v_token_hash;

  if v_inv.id is null or v_inv.status <> 'pending' or v_inv.expires_at < now() then
    raise exception using errcode = 'P0001', message = 'invitation_invalid';
  end if;

  select p.email into v_caller_email from public.profiles p where p.id = v_uid;

  if v_inv.email is not null and lower(coalesce(v_caller_email, '')) <> lower(v_inv.email) then
    raise exception using errcode = 'P0001', message = 'invitation_email_mismatch';
  end if;

  -- Create membership
  insert into public.memberships (firm_id, user_id, status)
  values (v_inv.firm_id, v_uid, 'active')
  returning id into v_membership_id;

  -- Assign invited roles
  insert into public.member_roles (firm_id, membership_id, role_key)
  select v_inv.firm_id, v_membership_id, r from unnest(v_inv.role_keys) r;

  -- Mark accepted
  update public.invitations
  set status = 'accepted', accepted_by = v_uid, accepted_at = now(), updated_at = now()
  where id = v_inv.id;

  -- Notify inviter
  if v_inv.created_by is not null then
    insert into public.notifications (firm_id, user_id, type, payload)
    values (
      v_inv.firm_id,
      v_inv.created_by,
      'invitation_accepted',
      jsonb_build_object('membership_id', v_membership_id, 'user_id', v_uid, 'email', v_caller_email)
    );
  end if;

  return v_membership_id;
end;
$$;

-- Function Execution Grants
revoke execute on function public.get_my_context() from public, anon;
grant execute on function public.get_my_context() to authenticated;

revoke execute on function public.create_firm(text, text, text) from public, anon;
grant execute on function public.create_firm(text, text, text) to authenticated;

revoke execute on function public.create_invitation(text[], text, integer) from public, anon;
grant execute on function public.create_invitation(text[], text, integer) to authenticated;

revoke execute on function public.revoke_invitation(uuid) from public, anon;
grant execute on function public.revoke_invitation(uuid) to authenticated;

revoke execute on function public.get_invitation_preview(text) from public;
grant execute on function public.get_invitation_preview(text) to authenticated, anon;

revoke execute on function public.accept_invitation(text) from public, anon;
grant execute on function public.accept_invitation(text) to authenticated;
