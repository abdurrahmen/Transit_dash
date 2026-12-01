-- =============================================================================
-- 015_storage.sql
-- Transit DZ — Documents Storage Bucket and Storage Access Policies
-- Prerequisites: 000-014.sql
-- Safe to run more than once.
-- =============================================================================

-- 1. Create documents bucket if not exists
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents',
  'documents',
  false,
  20971520, -- 20 MB in bytes
  array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = 20971520,
  allowed_mime_types = array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ];

-- 2. Storage Policies on storage.objects

-- Allow authenticated users to upload to documents bucket scoped by their firm_id
drop policy if exists "documents_bucket_insert" on storage.objects;
create policy "documents_bucket_insert"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'documents'
  and (storage.foldername(name))[1] = (select private.current_firm_id())::text
  and (select private.has_permission('documents.upload'))
);

-- Allow authenticated users to read documents they are authorized to see
drop policy if exists "documents_bucket_select" on storage.objects;
create policy "documents_bucket_select"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'documents'
  and exists (
    select 1
    from public.document_versions dv
    join public.documents d on d.id = dv.document_id
    where dv.storage_path = storage.objects.name
      and d.firm_id = (select private.current_firm_id())
      and (d.file_id is null or private.can_see_file(d.file_id))
      and (select private.has_permission('documents.read'))
  )
);
