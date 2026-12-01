-- =============================================================================
-- 014_functions_documents_misc.sql
-- Transit DZ — Document Versioning, Verification, Rejection, Access Logging, Notifications
-- Prerequisites: 000-011.sql
-- Safe to run more than once.
-- =============================================================================

-- 1. register_document_version
create or replace function public.register_document_version(
  p_client_id uuid,
  p_file_id uuid,
  p_document_type_id uuid,
  p_title text,
  p_storage_path text,
  p_original_name text,
  p_mime_type text,
  p_size_bytes bigint,
  p_document_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_doc_id uuid;
  v_version_id uuid;
  v_version_no integer;
  v_file_status public.file_status;
begin
  -- Check permission
  if not (select private.has_permission('documents.upload')) then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  v_firm_id := (select private.current_firm_id());
  if v_firm_id is null then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  -- Client-scoped documents also require clients.write
  if p_file_id is null then
    if not (select private.has_permission('clients.write')) then
      raise exception using errcode = '42501', message = 'forbidden';
    end if;

    -- Validate client exists in firm
    if not exists (
      select 1 from public.clients c
      where c.id = p_client_id and c.firm_id = v_firm_id
    ) then
      raise exception using errcode = 'P0002', message = 'not_found';
    end if;
  else
    -- File-scoped document: validate file visibility and state
    if not (select private.can_see_file(p_file_id)) then
      raise exception using errcode = '42501', message = 'forbidden';
    end if;

    select status into v_file_status
    from public.shipping_files
    where id = p_file_id and firm_id = v_firm_id;

    if v_file_status is null then
      raise exception using errcode = 'P0002', message = 'not_found';
    end if;

    if v_file_status != 'open' then
      raise exception using errcode = 'P0001', message = 'file_not_open';
    end if;
  end if;

  -- Validate storage path prefix: must start with {firm_id}/
  if not (p_storage_path like (v_firm_id::text || '/%')) then
    raise exception using errcode = 'P0001', message = 'invalid_storage_path';
  end if;

  -- If updating an existing document
  if p_document_id is not null then
    select id into v_doc_id
    from public.documents
    where id = p_document_id
      and firm_id = v_firm_id
      and deleted_at is null;

    if v_doc_id is null then
      raise exception using errcode = 'P0002', message = 'not_found';
    end if;

    -- Compute next version number
    select coalesce(max(version_no), 0) + 1 into v_version_no
    from public.document_versions
    where document_id = v_doc_id;

    -- Insert new version
    insert into public.document_versions (
      firm_id,
      document_id,
      version_no,
      storage_path,
      original_name,
      mime_type,
      size_bytes,
      status,
      uploaded_by,
      uploaded_at
    )
    values (
      v_firm_id,
      v_doc_id,
      v_version_no,
      p_storage_path,
      p_original_name,
      p_mime_type,
      p_size_bytes,
      'pending',
      auth.uid(),
      now()
    )
    returning id into v_version_id;

    -- Update current version on document
    update public.documents
    set current_version_id = v_version_id,
        updated_at = now()
    where id = v_doc_id;

  else
    -- Creating a new document
    v_version_no := 1;

    insert into public.documents (
      firm_id,
      client_id,
      file_id,
      document_type_id,
      title,
      created_by
    )
    values (
      v_firm_id,
      p_client_id,
      p_file_id,
      p_document_type_id,
      p_title,
      auth.uid()
    )
    returning id into v_doc_id;

    insert into public.document_versions (
      firm_id,
      document_id,
      version_no,
      storage_path,
      original_name,
      mime_type,
      size_bytes,
      status,
      uploaded_by,
      uploaded_at
    )
    values (
      v_firm_id,
      v_doc_id,
      v_version_no,
      p_storage_path,
      p_original_name,
      p_mime_type,
      p_size_bytes,
      'pending',
      auth.uid(),
      now()
    )
    returning id into v_version_id;

    update public.documents
    set current_version_id = v_version_id,
        updated_at = now()
    where id = v_doc_id;
  end if;

  return jsonb_build_object(
    'document_id', v_doc_id,
    'version_id', v_version_id,
    'version_no', v_version_no
  );
end;
$$;

revoke execute on function public.register_document_version(uuid, uuid, uuid, text, text, text, text, bigint, uuid) from public, anon;
grant execute on function public.register_document_version(uuid, uuid, uuid, text, text, text, text, bigint, uuid) to authenticated;

-- 2. verify_document
create or replace function public.verify_document(
  p_version_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_doc record;
  v_file_status public.file_status;
begin
  if not (select private.has_permission('documents.verify')) then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  v_firm_id := (select private.current_firm_id());
  if v_firm_id is null then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  -- Load document and version
  select
    dv.id as version_id,
    dv.document_id,
    d.firm_id,
    d.file_id,
    d.client_id,
    d.current_version_id,
    d.deleted_at
  into v_doc
  from public.document_versions dv
  join public.documents d on d.id = dv.document_id
  where dv.id = p_version_id and d.firm_id = v_firm_id;

  if v_doc is null or v_doc.deleted_at is not null then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;

  -- Check visibility
  if v_doc.file_id is not null then
    if not (select private.can_see_file(v_doc.file_id)) then
      raise exception using errcode = '42501', message = 'forbidden';
    end if;

    select status into v_file_status
    from public.shipping_files
    where id = v_doc.file_id;

    if v_file_status != 'open' then
      raise exception using errcode = 'P0001', message = 'file_not_open';
    end if;
  else
    if not (select private.has_permission('clients.read')) then
      raise exception using errcode = '42501', message = 'forbidden';
    end if;
  end if;

  -- Check only current version can be verified
  if v_doc.current_version_id != p_version_id then
    raise exception using errcode = 'P0001', message = 'not_current_version';
  end if;

  -- Update status to verified
  update public.document_versions
  set status = 'verified',
      verified_by = auth.uid(),
      verified_at = now(),
      updated_at = now()
  where id = p_version_id;

  return jsonb_build_object('success', true);
end;
$$;

revoke execute on function public.verify_document(uuid) from public, anon;
grant execute on function public.verify_document(uuid) to authenticated;

-- 3. reject_document
create or replace function public.reject_document(
  p_version_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_doc record;
  v_file_status public.file_status;
  v_clean_reason text;
begin
  if not (select private.has_permission('documents.verify')) then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  v_clean_reason := trim(coalesce(p_reason, ''));
  if length(v_clean_reason) < 5 then
    raise exception using errcode = 'P0001', message = 'reason_required';
  end if;

  v_firm_id := (select private.current_firm_id());
  if v_firm_id is null then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  -- Load document and version
  select
    dv.id as version_id,
    dv.document_id,
    dv.uploaded_by,
    d.firm_id,
    d.file_id,
    d.client_id,
    d.current_version_id,
    d.deleted_at
  into v_doc
  from public.document_versions dv
  join public.documents d on d.id = dv.document_id
  where dv.id = p_version_id and d.firm_id = v_firm_id;

  if v_doc is null or v_doc.deleted_at is not null then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;

  -- Check visibility
  if v_doc.file_id is not null then
    if not (select private.can_see_file(v_doc.file_id)) then
      raise exception using errcode = '42501', message = 'forbidden';
    end if;

    select status into v_file_status
    from public.shipping_files
    where id = v_doc.file_id;

    if v_file_status != 'open' then
      raise exception using errcode = 'P0001', message = 'file_not_open';
    end if;
  else
    if not (select private.has_permission('clients.read')) then
      raise exception using errcode = '42501', message = 'forbidden';
    end if;
  end if;

  -- Check only current version can be rejected
  if v_doc.current_version_id != p_version_id then
    raise exception using errcode = 'P0001', message = 'not_current_version';
  end if;

  -- Update status to rejected
  update public.document_versions
  set status = 'rejected',
      rejected_reason = v_clean_reason,
      verified_by = auth.uid(),
      verified_at = now(),
      updated_at = now()
  where id = p_version_id;

  -- Determine scope and notification metadata
  declare
    v_file_number text;
    v_client_name text;
    v_doc_type_name text;
    v_scope text;
  begin
    select dt.name into v_doc_type_name
    from public.documents d
    left join public.document_types dt on dt.id = d.document_type_id
    where d.id = v_doc.document_id;

    if v_doc.file_id is not null then
      v_scope := 'file';
      select sf.number into v_file_number
      from public.shipping_files sf
      where sf.id = v_doc.file_id;
    else
      v_scope := 'client';
      select c.name into v_client_name
      from public.clients c
      where c.id = v_doc.client_id;
    end if;

    -- Write notification for uploader
    if v_doc.uploaded_by is not null then
      insert into public.notifications (
        user_id,
        type,
        file_id,
        payload
      )
      values (
        v_doc.uploaded_by,
        'document_rejected',
        v_doc.file_id,
        jsonb_build_object(
          'scope', v_scope,
          'number', v_file_number,
          'client_id', v_doc.client_id,
          'client_name', v_client_name,
          'document_type_name', coalesce(v_doc_type_name, 'Document'),
          'document_id', v_doc.document_id,
          'version_id', p_version_id,
          'reason', v_clean_reason,
          'rejected_by', auth.uid()
        )
      );
    end if;
  end;

  return jsonb_build_object('success', true);
end;
$$;

revoke execute on function public.reject_document(uuid, text) from public, anon;
grant execute on function public.reject_document(uuid, text) to authenticated;

-- 4. delete_document
create or replace function public.delete_document(
  p_document_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_doc record;
  v_file_status public.file_status;
begin
  if not (select private.has_permission('documents.delete')) then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  v_firm_id := (select private.current_firm_id());
  if v_firm_id is null then
    raise exception using errcode = '42501', message = 'forbidden';
  end if;

  select d.*
  into v_doc
  from public.documents d
  where d.id = p_document_id and d.firm_id = v_firm_id and d.deleted_at is null;

  if v_doc is null then
    raise exception using errcode = 'P0002', message = 'not_found';
  end if;

  if v_doc.file_id is not null then
    if not (select private.can_see_file(v_doc.file_id)) then
      raise exception using errcode = '42501', message = 'forbidden';
    end if;

    select status into v_file_status
    from public.shipping_files
    where id = v_doc.file_id;

    if v_file_status != 'open' then
      raise exception using errcode = 'P0001', message = 'file_not_open';
    end if;
  else
    if not (select private.has_permission('clients.write')) then
      raise exception using errcode = '42501', message = 'forbidden';
    end if;
  end if;

  -- Soft delete
  update public.documents
  set deleted_at = now(),
      updated_at = now()
  where id = p_document_id;

  return jsonb_build_object('success', true);
end;
$$;

revoke execute on function public.delete_document(uuid) from public, anon;
grant execute on function public.delete_document(uuid) to authenticated;

-- 5. log_access
create or replace function public.log_access(
  p_entity_type text,
  p_entity_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_firm_id uuid;
  v_file_id uuid := null;
begin
  v_firm_id := (select private.current_firm_id());
  if v_firm_id is null then
    return;
  end if;

  -- If entity is a document_version, try to resolve file_id for audit scoping
  if p_entity_type = 'document_versions' then
    select d.file_id into v_file_id
    from public.document_versions dv
    join public.documents d on d.id = dv.document_id
    where dv.id = p_entity_id;
  end if;

  insert into public.audit_log (
    firm_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    file_id,
    changes,
    created_at
  )
  values (
    v_firm_id,
    auth.uid(),
    'documents.download',
    p_entity_type,
    p_entity_id,
    v_file_id,
    '{}'::jsonb,
    now()
  );
end;
$$;

revoke execute on function public.log_access(text, uuid) from public, anon;
grant execute on function public.log_access(text, uuid) to authenticated;

-- 6. mark_notifications_read
create or replace function public.mark_notifications_read(
  p_ids uuid[] default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.notifications
  set read_at = now()
  where user_id = auth.uid()
    and (p_ids is null or id = any(p_ids))
    and read_at is null;
end;
$$;

revoke execute on function public.mark_notifications_read(uuid[]) from public, anon;
grant execute on function public.mark_notifications_read(uuid[]) to authenticated;

-- 7. search_global
create or replace function public.search_global(
  p_q text
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_norm text;
  v_files jsonb;
  v_clients jsonb;
begin
  v_norm := private.norm(p_q);
  if v_norm is null or trim(v_norm) = '' then
    return jsonb_build_object('files', '[]'::jsonb, 'clients', '[]'::jsonb);
  end if;

  -- 8 files matching search_text
  select coalesce(jsonb_agg(f_row), '[]'::jsonb)
  into v_files
  from (
    select
      sf.id,
      sf.number,
      c.name as client_name,
      sf.goods_description
    from public.shipping_files sf
    join public.clients c on c.id = sf.client_id
    where sf.search_text ilike ('%' || v_norm || '%')
    order by sf.updated_at desc
    limit 8
  ) f_row;

  -- 8 clients matching search_text
  select coalesce(jsonb_agg(c_row), '[]'::jsonb)
  into v_clients
  from (
    select
      c.id,
      c.name,
      c.nif
    from public.clients c
    where c.search_text ilike ('%' || v_norm || '%')
      and c.archived_at is null
    order by c.name asc
    limit 8
  ) c_row;

  return jsonb_build_object(
    'files', v_files,
    'clients', v_clients
  );
end;
$$;

revoke execute on function public.search_global(text) from public, anon;
grant execute on function public.search_global(text) to authenticated;

