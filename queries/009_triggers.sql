-- =============================================================================
-- 009_triggers.sql
-- Transit DZ — Triggers for Timestamps, Validation, Audit Logging, and Auth Profiles
-- Prerequisites: 000-008.sql
-- Safe to run more than once.
-- =============================================================================

-- 1. Timestamp Triggers (updated_at)
drop trigger if exists set_updated_at_firms on public.firms;
create trigger set_updated_at_firms
  before update on public.firms
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_profiles on public.profiles;
create trigger set_updated_at_profiles
  before update on public.profiles
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_memberships on public.memberships;
create trigger set_updated_at_memberships
  before update on public.memberships
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_delegates on public.delegates;
create trigger set_updated_at_delegates
  before update on public.delegates
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_invitations on public.invitations;
create trigger set_updated_at_invitations
  before update on public.invitations
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_business_rules on public.business_rules;
create trigger set_updated_at_business_rules
  before update on public.business_rules
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_clients on public.clients;
create trigger set_updated_at_clients
  before update on public.clients
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_client_contacts on public.client_contacts;
create trigger set_updated_at_client_contacts
  before update on public.client_contacts
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_product_families on public.product_families;
create trigger set_updated_at_product_families
  before update on public.product_families
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_document_types on public.document_types;
create trigger set_updated_at_document_types
  before update on public.document_types
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_shipping_files on public.shipping_files;
create trigger set_updated_at_shipping_files
  before update on public.shipping_files
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_file_containers on public.file_containers;
create trigger set_updated_at_file_containers
  before update on public.file_containers
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_documents on public.documents;
create trigger set_updated_at_documents
  before update on public.documents
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_document_versions on public.document_versions;
create trigger set_updated_at_document_versions
  before update on public.document_versions
  for each row execute function private.set_updated_at();

drop trigger if exists set_updated_at_authorisations on public.authorisations;
create trigger set_updated_at_authorisations
  before update on public.authorisations
  for each row execute function private.set_updated_at();

-- 2. Business Rules Validation Trigger
create or replace function private.validate_business_rule()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_int integer;
  v_bool boolean;
  v_text text;
  v_date date;
begin
  -- Attribute actor
  new.updated_by = auth.uid();

  case new.key
    when 'declaration_window_days', 'temporary_storage_days', 'removal_after_release_days' then
      begin
        v_int := (new.value)::text::integer;
        if v_int < 1 or v_int > 365 then
          raise exception using errcode = 'P0001', message = 'invalid_rule_value';
        end if;
      exception when others then
        raise exception using errcode = 'P0001', message = 'invalid_rule_value';
      end;

    when 'deadline_warning_days' then
      begin
        v_int := (new.value)::text::integer;
        if v_int < 0 or v_int > 30 then
          raise exception using errcode = 'P0001', message = 'invalid_rule_value';
        end if;
      exception when others then
        raise exception using errcode = 'P0001', message = 'invalid_rule_value';
      end;

    when 'authorisation_warning_days' then
      begin
        v_int := (new.value)::text::integer;
        if v_int < 0 or v_int > 90 then
          raise exception using errcode = 'P0001', message = 'invalid_rule_value';
        end if;
      exception when others then
        raise exception using errcode = 'P0001', message = 'invalid_rule_value';
      end;

    when 'delegate_notice_days' then
      begin
        v_int := (new.value)::text::integer;
        if v_int < 1 or v_int > 60 then
          raise exception using errcode = 'P0001', message = 'invalid_rule_value';
        end if;
      exception when others then
        raise exception using errcode = 'P0001', message = 'invalid_rule_value';
      end;

    when 'bad_required_before_declaration', 'undeclared_may_prepare' then
      begin
        v_bool := (new.value)::text::boolean;
      exception when others then
        raise exception using errcode = 'P0001', message = 'invalid_rule_value';
      end;

    when 'bad_required_from' then
      begin
        v_text := trim(both '"' from (new.value)::text);
        v_date := v_text::date;
      exception when others then
        raise exception using errcode = 'P0001', message = 'invalid_rule_value';
      end;

    when 'file_number_prefix' then
      v_text := trim(both '"' from (new.value)::text);
      if v_text !~ '^[A-Z]{2,5}$' then
        raise exception using errcode = 'P0001', message = 'invalid_rule_value';
      end if;

    else
      raise exception using errcode = 'P0001', message = 'invalid_rule_key';
  end case;

  return new;
end;
$$;

drop trigger if exists validate_business_rule_trigger on public.business_rules;
create trigger validate_business_rule_trigger
  before insert or update on public.business_rules
  for each row execute function private.validate_business_rule();

-- 3. Audit Log Trigger Function
create or replace function private.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_entity_id uuid;
  v_file_id uuid := null;
  v_changes jsonb := '{}'::jsonb;
  v_old_json jsonb;
  v_new_json jsonb;
  v_key text;
begin
  if TG_OP = 'INSERT' then
    v_new_json := to_jsonb(new) - 'updated_at' - 'created_at' - 'search_text';
    v_firm_id := (v_new_json->>'firm_id')::uuid;
    if v_new_json ? 'id' then
      v_entity_id := (v_new_json->>'id')::uuid;
    elsif v_new_json ? 'membership_id' then
      v_entity_id := (v_new_json->>'membership_id')::uuid;
    end if;
    v_changes := jsonb_build_object('new', v_new_json);

  elsif TG_OP = 'DELETE' then
    v_old_json := to_jsonb(old) - 'updated_at' - 'created_at' - 'search_text';
    v_firm_id := (v_old_json->>'firm_id')::uuid;
    if v_old_json ? 'id' then
      v_entity_id := (v_old_json->>'id')::uuid;
    elsif v_old_json ? 'membership_id' then
      v_entity_id := (v_old_json->>'membership_id')::uuid;
    end if;
    v_changes := jsonb_build_object('old', v_old_json);

  elsif TG_OP = 'UPDATE' then
    v_old_json := to_jsonb(old) - 'updated_at' - 'created_at' - 'search_text';
    v_new_json := to_jsonb(new) - 'updated_at' - 'created_at' - 'search_text';
    v_firm_id := (v_new_json->>'firm_id')::uuid;
    if v_new_json ? 'id' then
      v_entity_id := (v_new_json->>'id')::uuid;
    elsif v_new_json ? 'membership_id' then
      v_entity_id := (v_new_json->>'membership_id')::uuid;
    end if;

    -- Compute field diff
    for v_key in select jsonb_object_keys(v_new_json) loop
      if (v_old_json->v_key) is distinct from (v_new_json->v_key) then
        v_changes := v_changes || jsonb_build_object(
          v_key,
          jsonb_build_object('old', v_old_json->v_key, 'new', v_new_json->v_key)
        );
      end if;
    end loop;

    -- Skip if no substantive changes
    if v_changes = '{}'::jsonb then
      return new;
    end if;
  end if;

  -- Determine file_id if applicable
  if TG_TABLE_NAME = 'shipping_files' then
    v_file_id := v_entity_id;
  elsif TG_OP = 'DELETE' then
    if v_old_json ? 'file_id' then
      v_file_id := (v_old_json->>'file_id')::uuid;
    end if;
  else
    if v_new_json ? 'file_id' then
      v_file_id := (v_new_json->>'file_id')::uuid;
    end if;
  end if;

  if v_firm_id is not null then
    insert into public.audit_log (
      firm_id,
      actor_id,
      action,
      entity_type,
      entity_id,
      file_id,
      changes
    ) values (
      v_firm_id,
      auth.uid(),
      TG_TABLE_NAME || '.' || lower(TG_OP),
      TG_TABLE_NAME,
      v_entity_id,
      v_file_id,
      v_changes
    );
  end if;

  if TG_OP = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

-- Attach audit triggers to M1 tables
drop trigger if exists audit_memberships on public.memberships;
create trigger audit_memberships
  after insert or update or delete on public.memberships
  for each row execute function private.audit_row();

drop trigger if exists audit_member_roles on public.member_roles;
create trigger audit_member_roles
  after insert or update or delete on public.member_roles
  for each row execute function private.audit_row();

drop trigger if exists audit_delegates on public.delegates;
create trigger audit_delegates
  after insert or update or delete on public.delegates
  for each row execute function private.audit_row();

drop trigger if exists audit_business_rules on public.business_rules;
create trigger audit_business_rules
  after insert or update or delete on public.business_rules
  for each row execute function private.audit_row();

drop trigger if exists audit_invitations on public.invitations;
create trigger audit_invitations
  after insert or update or delete on public.invitations
  for each row execute function private.audit_row();

drop trigger if exists audit_clients on public.clients;
create trigger audit_clients
  after insert or update or delete on public.clients
  for each row execute function private.audit_row();

drop trigger if exists audit_client_contacts on public.client_contacts;
create trigger audit_client_contacts
  after insert or update or delete on public.client_contacts
  for each row execute function private.audit_row();

drop trigger if exists audit_product_families on public.product_families;
create trigger audit_product_families
  after insert or update or delete on public.product_families
  for each row execute function private.audit_row();

drop trigger if exists audit_document_types on public.document_types;
create trigger audit_document_types
  after insert or update or delete on public.document_types
  for each row execute function private.audit_row();

drop trigger if exists audit_product_family_documents on public.product_family_documents;
create trigger audit_product_family_documents
  after insert or update or delete on public.product_family_documents
  for each row execute function private.audit_row();

drop trigger if exists audit_shipping_files on public.shipping_files;
create trigger audit_shipping_files
  after insert or update or delete on public.shipping_files
  for each row execute function private.audit_row();

drop trigger if exists audit_file_containers on public.file_containers;
create trigger audit_file_containers
  after insert or update or delete on public.file_containers
  for each row execute function private.audit_row();

drop trigger if exists audit_documents on public.documents;
create trigger audit_documents
  after insert or update or delete on public.documents
  for each row execute function private.audit_row();

drop trigger if exists audit_document_versions on public.document_versions;
create trigger audit_document_versions
  after insert or update or delete on public.document_versions
  for each row execute function private.audit_row();

drop trigger if exists audit_authorisations on public.authorisations;
create trigger audit_authorisations
  after insert or update or delete on public.authorisations
  for each row execute function private.audit_row();

-- 3b. Client Triggers (Search text and Archive guard)
create or replace function private.update_client_search_text()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.search_text := private.norm(
    coalesce(new.name, '') || ' ' ||
    coalesce(new.nif, '') || ' ' ||
    coalesce(new.trade_register_no, '') || ' ' ||
    coalesce(new.phone, '')
  );
  return new;
end;
$$;

drop trigger if exists client_search_text_trigger on public.clients;
create trigger client_search_text_trigger
  before insert or update on public.clients
  for each row execute function private.update_client_search_text();

-- 3c. File Triggers (Search text)
create or replace function private.update_file_search_text()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_containers text;
begin
  select coalesce(string_agg(fc.container_no, ' '), '')
  into v_containers
  from public.file_containers fc
  where fc.file_id = new.id;

  new.search_text := private.norm(
    coalesce(new.number, '') || ' ' ||
    coalesce(new.goods_description, '') || ' ' ||
    coalesce(new.bill_of_lading_no, '') || ' ' ||
    coalesce(new.invoice_no, '') || ' ' ||
    coalesce(new.declaration_no, '') || ' ' ||
    coalesce(new.client_reference, '') || ' ' ||
    coalesce(v_containers, '')
  );
  return new;
end;
$$;

drop trigger if exists file_search_text_trigger on public.shipping_files;
create trigger file_search_text_trigger
  before insert or update on public.shipping_files
  for each row execute function private.update_file_search_text();

create or replace function private.sync_container_search_text()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_file_id uuid;
begin
  if TG_OP = 'DELETE' then
    v_file_id := old.file_id;
  else
    v_file_id := new.file_id;
  end if;

  update public.shipping_files sf
  set updated_at = now()
  where sf.id = v_file_id;

  return null;
end;
$$;

drop trigger if exists container_sync_file_search_text on public.file_containers;
create trigger container_sync_file_search_text
  after insert or update or delete on public.file_containers
  for each row execute function private.sync_container_search_text();

create or replace function private.guard_client_archive()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.archived_at is distinct from old.archived_at then
    if not (select private.has_permission('clients.archive')) then
      raise exception using errcode = '42501', message = 'forbidden';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists client_archive_guard_trigger on public.clients;
create trigger client_archive_guard_trigger
  before update on public.clients
  for each row execute function private.guard_client_archive();

-- 4. Audit Log Immutability Trigger
create or replace function private.audit_log_immutable()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_log is append-only and cannot be modified or truncated';
end;
$$;

drop trigger if exists audit_log_immutable_trigger on public.audit_log;
create trigger audit_log_immutable_trigger
  before update or delete on public.audit_log
  for each statement execute function private.audit_log_immutable();

-- 5. User Profile Synchronization from auth.users
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
  v_phone text;
  v_locale text;
begin
  v_full_name := coalesce(
    new.raw_user_meta_data->>'full_name',
    split_part(coalesce(new.email, 'User'), '@', 1)
  );
  v_phone := new.raw_user_meta_data->>'phone';
  v_locale := coalesce(new.raw_user_meta_data->>'locale', 'fr');
  if v_locale not in ('fr', 'ar') then
    v_locale := 'fr';
  end if;

  insert into public.profiles (id, full_name, email, phone, locale)
  values (
    new.id,
    v_full_name,
    coalesce(new.email, ''),
    v_phone,
    v_locale
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = case when excluded.full_name <> '' then excluded.full_name else profiles.full_name end,
    updated_at = now();

  return new;
end;
$$;

-- Trigger on auth.users if auth schema exists
do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'auth') then
    drop trigger if exists on_auth_user_created on auth.users;
    create trigger on_auth_user_created
      after insert or update of email on auth.users
      for each row execute function private.handle_new_user();

    -- Idempotent backfill of profiles for existing users
    insert into public.profiles (id, full_name, email, phone, locale)
    select
      u.id,
      coalesce(u.raw_user_meta_data->>'full_name', split_part(coalesce(u.email, 'User'), '@', 1)),
      coalesce(u.email, ''),
      u.raw_user_meta_data->>'phone',
      case when u.raw_user_meta_data->>'locale' in ('fr', 'ar') then u.raw_user_meta_data->>'locale' else 'fr' end
    from auth.users u
    on conflict (id) do nothing;
  end if;
end $$;
