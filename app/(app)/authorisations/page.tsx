import React from 'react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { getContext, can } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';
import { NoPermission } from '@/components/ui/no-permission';
import {
  AuthorisationsTrackerView,
  type AuthorisationItem,
} from '@/components/authorisations/authorisations-tracker-view';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('authorisations');
  return { title: `${t('title')} · Transit DZ` };
}

interface PageProps {
  searchParams: Promise<{
    tab?: 'todo' | 'expiring' | 'all';
    q?: string;
    client?: string;
    status?: string;
    authorisation?: string;
  }>;
}

export default async function AuthorisationsPage(props: PageProps) {
  const context = await getContext();
  if (!context || !can(context, 'authorisations.read') || !context.firm?.id) {
    return <NoPermission />;
  }

  const firmId = context.firm.id;
  const searchParams = await props.searchParams;
  const activeTab = searchParams.tab || 'todo';

  const canWrite = can(context, 'authorisations.write');
  const canReadFiles = can(context, 'files.read_all');

  const supabase = await createClient();

  // 1. Fetch authorisations with relations
  const { data: rawAuthorisations } = await supabase
    .from('authorisations')
    .select(`
      id,
      firm_id,
      client_id,
      file_id,
      kind,
      issuing_body,
      reference,
      status,
      requested_on,
      obtained_on,
      expires_on,
      single_window_entered_on,
      document_id,
      notes,
      updated_at,
      created_at,
      client:clients!authorisations_client_id_fkey(id, name),
      file:shipping_files!authorisations_file_id_fkey(id, number),
      document:documents!authorisations_document_id_fkey(
        id,
        current_version_id,
        current_version:document_versions!documents_current_version_fkey(original_name)
      )
    `)
    .eq('firm_id', firmId)
    .order('created_at', { ascending: false });

  // 2. Fetch clients for combobox and filters
  const { data: clientsData } = await supabase
    .from('clients')
    .select('id, name')
    .eq('firm_id', firmId)
    .is('archived_at', null)
    .order('name');

  // 3. Fetch open files for file selector
  const { data: filesData } = await supabase
    .from('shipping_files')
    .select('id, number, client_id, status')
    .eq('firm_id', firmId)
    .eq('status', 'open')
    .order('number');

  // 4. Fetch document type ID for 'Autorisation ou certificat'
  const { data: docTypeData } = await supabase
    .from('document_types')
    .select('id')
    .eq('firm_id', firmId)
    .eq('name', 'Autorisation ou certificat')
    .is('archived_at', null)
    .maybeSingle();

  // 5. Fetch warning days rule
  const { data: ruleData } = await supabase
    .from('business_rules')
    .select('value')
    .eq('firm_id', firmId)
    .eq('key', 'authorisation_warning_days')
    .maybeSingle();

  const warningDays = typeof ruleData?.value === 'number' ? ruleData.value : 15;

  // Format authorisations data
  const authorisations: AuthorisationItem[] = (rawAuthorisations || []).map((row) => {
    const clientObj = Array.isArray(row.client) ? row.client[0] : row.client;
    const fileObj = Array.isArray(row.file) ? row.file[0] : row.file;
    const docObj = Array.isArray(row.document) ? row.document[0] : row.document;
    const currentVersionObj = docObj && (Array.isArray(docObj.current_version) ? docObj.current_version[0] : docObj.current_version);

    return {
      id: row.id,
      firm_id: row.firm_id,
      client_id: row.client_id,
      client_name: clientObj?.name || '—',
      file_id: row.file_id,
      file_number: fileObj?.number || null,
      kind: row.kind,
      issuing_body: row.issuing_body,
      reference: row.reference,
      status: row.status as 'to_request' | 'requested' | 'obtained' | 'refused',
      requested_on: row.requested_on,
      obtained_on: row.obtained_on,
      expires_on: row.expires_on,
      single_window_entered_on: row.single_window_entered_on,
      document_id: row.document_id,
      notes: row.notes,
      updated_at: row.updated_at,
      created_at: row.created_at,
      document: docObj
        ? {
            id: docObj.id,
            current_version_id: docObj.current_version_id,
            original_name: currentVersionObj?.original_name || null,
          }
        : null,
    };
  });

  return (
    <AuthorisationsTrackerView
      firmId={firmId}
      authorisations={authorisations}
      clients={clientsData || []}
      files={filesData || []}
      documentTypeId={docTypeData?.id}
      activeTab={activeTab}
      warningDays={warningDays}
      canWrite={canWrite}
      canReadFiles={canReadFiles}
    />
  );
}
