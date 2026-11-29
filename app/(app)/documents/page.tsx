import React from 'react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { getContext, can } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';
import { NoPermission } from '@/components/ui/no-permission';
import {
  DocumentsQueueView,
  QueueToVerifyItem,
  QueueRejectedItem,
  QueueMissingItem,
} from '@/components/documents/documents-queue-view';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('documents');
  return { title: `${t('queue.title')} · Transit DZ` };
}

interface PageProps {
  searchParams: Promise<{
    tab?: 'to_verify' | 'rejected' | 'missing';
    q?: string;
    client?: string;
    type?: string;
    assignee?: string;
  }>;
}

export default async function DocumentsPage(props: PageProps) {
  const context = await getContext();
  if (!context || !can(context, 'documents.read') || !context.firm?.id) {
    return <NoPermission />;
  }

  const firmId = context.firm.id;
  const searchParams = await props.searchParams;
  const activeTab = searchParams.tab || 'to_verify';

  const canVerify = can(context, 'documents.verify');
  const canUpload = can(context, 'documents.upload');

  const supabase = await createClient();

  // 1. Fetch filter options
  const [clientsRes, typesRes, teamRes] = await Promise.all([
    supabase
      .from('clients')
      .select('id, name')
      .eq('firm_id', firmId)
      .is('archived_at', null)
      .order('name'),
    supabase
      .from('document_types')
      .select('id, name, scope')
      .eq('firm_id', firmId)
      .is('archived_at', null)
      .order('sort'),
    supabase
      .from('team_members')
      .select('user_id, full_name')
      .eq('firm_id', firmId)
      .eq('status', 'active'),
  ]);

  const clients = (clientsRes.data || []).map((c) => ({ id: c.id, name: c.name }));
  const documentTypes = (typesRes.data || []).map((t) => ({ id: t.id, name: t.name }));
  const assignees = (teamRes.data || []).map((m) => ({ id: m.user_id, name: m.full_name }));

  // Helper map for assignee full names
  const assigneeNameMap = new Map<string, string>();
  (teamRes.data || []).forEach((m) => assigneeNameMap.set(m.user_id, m.full_name));

  // 2. Fetch documents for first two tabs (current versions with status pending or rejected)
  const { data: docsWithVersions } = await supabase
    .from('documents')
    .select(`
      id,
      file_id,
      client_id,
      current_version_id,
      deleted_at,
      clients (name),
      shipping_files (number),
      document_types (id, name, scope),
      document_versions!documents_current_version_fkey (
        id,
        version_no,
        original_name,
        size_bytes,
        status,
        rejected_reason,
        verified_by,
        verified_at,
        uploaded_by,
        uploaded_at
      )
    `)
    .eq('firm_id', firmId)
    .is('deleted_at', null)
    .not('current_version_id', 'is', null);

  const toVerifyList: QueueToVerifyItem[] = [];
  const rejectedList: QueueRejectedItem[] = [];

  // Resolve uploader names
  const uploaderIds = new Set<string>();
  (docsWithVersions || []).forEach((d) => {
    const v = d.document_versions as unknown as {
      uploaded_by: string;
      verified_by: string | null;
    } | null;
    if (v?.uploaded_by) uploaderIds.add(v.uploaded_by);
    if (v?.verified_by) uploaderIds.add(v.verified_by);
  });

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name')
    .in('id', Array.from(uploaderIds));

  const profileMap = new Map<string, string>();
  (profiles || []).forEach((p) => profileMap.set(p.id, p.full_name));

  (docsWithVersions || []).forEach((doc) => {
    const v = doc.document_versions as unknown as {
      id: string;
      version_no: number;
      original_name: string;
      size_bytes: number;
      status: 'pending' | 'verified' | 'rejected';
      rejected_reason: string | null;
      verified_by: string | null;
      verified_at: string | null;
      uploaded_by: string;
      uploaded_at: string;
    } | null;

    if (!v) return;

    const client = doc.clients as unknown as { name: string } | null;
    const file = doc.shipping_files as unknown as { number: string } | null;
    const docType = doc.document_types as unknown as {
      id: string;
      name: string;
      scope: 'file' | 'client';
    } | null;

    if (!docType || !client) return;

    if (v.status === 'pending') {
      toVerifyList.push({
        version_id: v.id,
        document_id: doc.id,
        file_id: doc.file_id,
        file_number: file?.number || null,
        client_id: doc.client_id,
        client_name: client.name,
        document_type_id: docType.id,
        document_type_name: docType.name,
        document_type_scope: docType.scope,
        version_no: v.version_no,
        uploaded_by: v.uploaded_by,
        uploader_name: profileMap.get(v.uploaded_by) || 'Utilisateur',
        uploaded_at: v.uploaded_at,
        size_bytes: v.size_bytes,
        original_name: v.original_name,
      });
    } else if (v.status === 'rejected') {
      rejectedList.push({
        version_id: v.id,
        document_id: doc.id,
        file_id: doc.file_id,
        file_number: file?.number || null,
        client_id: doc.client_id,
        client_name: client.name,
        document_type_id: docType.id,
        document_type_name: docType.name,
        document_type_scope: docType.scope,
        version_no: v.version_no,
        rejected_reason: v.rejected_reason || '',
        rejected_by: v.verified_by,
        rejector_name: v.verified_by ? profileMap.get(v.verified_by) || null : null,
        verified_at: v.verified_at,
        original_name: v.original_name,
      });
    }
  });

  // Sort to_verify by oldest upload first
  toVerifyList.sort(
    (a, b) => new Date(a.uploaded_at).getTime() - new Date(b.uploaded_at).getTime()
  );

  // Sort rejected by oldest rejection first
  rejectedList.sort(
    (a, b) => new Date(a.verified_at || '').getTime() - new Date(b.verified_at || '').getTime()
  );

  // 3. Fetch missing rows from file_checklist for open files
  const { data: missingData } = await supabase
    .from('file_checklist')
    .select(
      'file_id, file_number, client_id, client_name, document_type_id, document_type_name, document_type_scope, document_id, assigned_to, next_deadline_on'
    )
    .eq('status', 'missing')
    .eq('file_status', 'open');

  const missingList: QueueMissingItem[] = (missingData || []).map((row) => ({
    file_id: row.file_id,
    file_number: row.file_number,
    client_id: row.client_id,
    client_name: row.client_name,
    document_type_id: row.document_type_id,
    document_type_name: row.document_type_name,
    document_type_scope: row.document_type_scope as 'file' | 'client',
    document_id: row.document_id,
    assigned_to: row.assigned_to,
    assignee_name: row.assigned_to ? assigneeNameMap.get(row.assigned_to) || null : null,
    next_deadline_on: row.next_deadline_on,
  }));

  // Sort missing by next deadline first, files without one last
  missingList.sort((a, b) => {
    if (!a.next_deadline_on) return 1;
    if (!b.next_deadline_on) return -1;
    return new Date(a.next_deadline_on).getTime() - new Date(b.next_deadline_on).getTime();
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <DocumentsQueueView
        firmId={firmId}
        activeTab={activeTab}
        toVerifyList={toVerifyList}
        rejectedList={rejectedList}
        missingList={missingList}
        clients={clients}
        documentTypes={documentTypes}
        assignees={assignees}
        canVerify={canVerify}
        canUpload={canUpload}
      />
    </div>
  );
}
