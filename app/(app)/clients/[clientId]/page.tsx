import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { getContext, can } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';
import { NoPermission } from '@/components/ui/no-permission';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ContactsManager, type ClientContact } from './contacts-manager';
import { ClientHeaderActions } from './client-header-actions';
import { ClientFilesTab, type ClientFileListItem } from './client-files-tab';
import { DocumentList, type ChecklistRowItem, type OtherDocumentItem } from '@/components/documents/document-list';
import type { DocTypeOption } from '@/components/documents/add-document-dialog';
import type { VersionInfo } from '@/components/documents/versions-popover';

interface ClientPageProps {
  params: Promise<{
    clientId: string;
  }>;
}

export async function generateMetadata(props: ClientPageProps): Promise<Metadata> {
  const params = await props.params;
  const context = await getContext();
  if (!context?.firm?.id) return { title: 'Client · Transit DZ' };

  const supabase = await createClient();
  const { data: client } = await supabase
    .from('clients')
    .select('name')
    .eq('id', params.clientId)
    .eq('firm_id', context.firm.id)
    .maybeSingle();

  return {
    title: `${client?.name || 'Client'} · Transit DZ`,
  };
}

export default async function ClientDetailPage(props: ClientPageProps) {
  const context = await getContext();
  if (!can(context, 'clients.read') || !context?.firm?.id) {
    return <NoPermission />;
  }

  const params = await props.params;
  const clientId = params.clientId;
  const firmId = context.firm.id;

  const supabase = await createClient();

  const { data: client, error: clientError } = await supabase
    .from('clients')
    .select(
      'id, name, legal_form, trade_register_no, nif, nis, tax_article, address, city, wilaya, phone, email, bank_name, notes, archived_at, created_at, updated_at',
    )
    .eq('id', clientId)
    .eq('firm_id', firmId)
    .maybeSingle();

  if (clientError || !client) {
    notFound();
  }

  const { data: contactsData } = await supabase
    .from('client_contacts')
    .select(
      'id, client_id, full_name, job_title, phone, email, is_primary, notes',
    )
    .eq('client_id', clientId)
    .eq('firm_id', firmId)
    .order('is_primary', { ascending: false })
    .order('full_name', { ascending: true });

  const contacts = (contactsData || []) as ClientContact[];
  const isArchived = Boolean(client.archived_at);

  const { data: clientFilesData } = await supabase
    .from('file_list')
    .select(`
      id,
      firm_id,
      number,
      stage,
      status,
      client_id,
      client_name,
      assigned_to,
      assignee_name,
      goods_description,
      arrived_on,
      declaration_status,
      customs_channel,
      next_deadline_on,
      next_deadline_kind,
      next_deadline_severity,
      missing_count,
      updated_at,
      created_at
    `)
    .eq('client_id', clientId)
    .order('created_at', { ascending: false });

  const clientFiles = (clientFilesData || []) as ClientFileListItem[];

  // Fetch client-level document types
  const { data: rawClientTypes } = await supabase
    .from('document_types')
    .select('id, name, scope, sort')
    .eq('firm_id', firmId)
    .eq('scope', 'client')
    .is('archived_at', null)
    .order('sort');

  // Fetch all active document types for adding an unlisted document
  const { data: rawAllTypes } = await supabase
    .from('document_types')
    .select('id, name, scope')
    .eq('firm_id', firmId)
    .is('archived_at', null)
    .order('sort');

  const documentTypes: DocTypeOption[] = (rawAllTypes || []).map((t) => ({
    id: t.id,
    name: t.name,
    scope: t.scope as 'file' | 'client',
  }));

  // Fetch client-level documents (file_id is null)
  const { data: rawClientDocs } = await supabase
    .from('documents')
    .select(`
      id,
      client_id,
      file_id,
      document_type_id,
      title,
      current_version_id,
      created_at,
      document_types (id, name, scope, sort),
      document_versions!documents_current_version_fkey (
        id,
        version_no,
        original_name,
        size_bytes,
        status,
        rejected_reason,
        uploaded_by,
        uploaded_at
      )
    `)
    .eq('client_id', clientId)
    .is('file_id', null)
    .is('deleted_at', null)
    .order('created_at', { ascending: false });

  // Resolve uploaders
  const clientUploaderIds = new Set<string>();
  (rawClientDocs || []).forEach((d) => {
    const v = d.document_versions as unknown as { uploaded_by?: string } | null;
    if (v?.uploaded_by) clientUploaderIds.add(v.uploaded_by);
  });

  const { data: clientUploaderProfiles } = clientUploaderIds.size > 0
    ? await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', Array.from(clientUploaderIds))
    : { data: [] };

  const clientUploaderMap = new Map<string, string>();
  (clientUploaderProfiles || []).forEach((p) => clientUploaderMap.set(p.id, p.full_name));

  // Build client checklist rows
  const clientChecklist: ChecklistRowItem[] = (rawClientTypes || []).map((dt) => {
    const doc = (rawClientDocs || []).find((d) => d.document_type_id === dt.id);
    const v = doc?.document_versions as unknown as {
      id: string;
      version_no: number;
      original_name: string;
      size_bytes: number;
      status: 'pending' | 'verified' | 'rejected';
      rejected_reason: string | null;
      uploaded_by: string;
      uploaded_at: string;
    } | null;

    return {
      file_id: null,
      document_type_id: dt.id,
      document_id: doc?.id || null,
      status: v?.status || 'missing',
      document_type_name: dt.name,
      document_type_scope: 'client',
      document_type_sort: dt.sort,
      version_id: v?.id || null,
      version_no: v?.version_no || null,
      original_name: v?.original_name || null,
      size_bytes: v?.size_bytes || null,
      uploaded_at: v?.uploaded_at || null,
      uploaded_by: v?.uploaded_by || null,
      uploader_name: v?.uploaded_by ? clientUploaderMap.get(v.uploaded_by) || null : null,
      rejected_reason: v?.rejected_reason || null,
    };
  });

  const clientChecklistTypeIds = (rawClientTypes || []).map((t) => t.id);
  const otherClientDocs: OtherDocumentItem[] = (rawClientDocs || [])
    .filter((d) => !clientChecklistTypeIds.includes(d.document_type_id))
    .map((d) => {
      const v = d.document_versions as unknown as {
        id: string;
        version_no: number;
        original_name: string;
        size_bytes: number;
        status: 'pending' | 'verified' | 'rejected';
        rejected_reason: string | null;
        uploaded_by: string;
        uploaded_at: string;
      } | null;
      const dt = d.document_types as unknown as { name: string } | null;

      return {
        id: d.id,
        client_id: d.client_id,
        file_id: null,
        document_type_id: d.document_type_id,
        document_type_name: dt?.name || 'Document',
        title: d.title,
        current_version_id: d.current_version_id,
        version_no: v?.version_no || 1,
        original_name: v?.original_name || null,
        size_bytes: v?.size_bytes || null,
        status: v?.status || 'pending',
        uploaded_at: v?.uploaded_at || null,
        uploaded_by: v?.uploaded_by || null,
        uploader_name: v?.uploaded_by ? clientUploaderMap.get(v.uploaded_by) || null : null,
        rejected_reason: v?.rejected_reason || null,
      };
    });

  // Fetch all versions for all client documents
  const allClientDocIds = (rawClientDocs || []).map((d) => d.id);
  const clientVersionsByDocId: Record<string, VersionInfo[]> = {};
  if (allClientDocIds.length > 0) {
    const { data: vData } = await supabase
      .from('document_versions')
      .select(`
        id,
        document_id,
        version_no,
        original_name,
        size_bytes,
        status,
        uploaded_at,
        uploaded_by,
        rejected_reason,
        profiles:uploaded_by (full_name)
      `)
      .in('document_id', allClientDocIds)
      .order('version_no', { ascending: false });

    (vData || []).forEach((v) => {
      const p = v.profiles as unknown as { full_name?: string } | null;
      if (!clientVersionsByDocId[v.document_id]) {
        clientVersionsByDocId[v.document_id] = [];
      }
      clientVersionsByDocId[v.document_id].push({
        id: v.id,
        version_no: v.version_no,
        original_name: v.original_name,
        size_bytes: v.size_bytes,
        status: v.status as 'pending' | 'verified' | 'rejected',
        uploaded_at: v.uploaded_at,
        uploader_name: p?.full_name || null,
        rejected_reason: v.rejected_reason,
      });
    });
  }

  const t = await getTranslations('clients');
  const tLegal = await getTranslations('clients.legalForms');
  const canWrite = can(context, 'clients.write');
  const canArchive = can(context, 'clients.archive');
  const canCreateFile = can(context, 'files.create');
  const canUploadDocs = can(context, 'documents.upload') && canWrite;
  const canVerifyDocs = can(context, 'documents.verify');
  const canDeleteDocs = can(context, 'documents.delete') && canWrite;
  const canReadDocs = can(context, 'documents.read');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">{client.name}</h1>
            {isArchived && (
              <Badge variant="secondary" className="text-sm">
                {t('detail.archivedBadge')}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground font-mono">
            {client.nif ? (
              <div>
                NIF: <bdi className="font-semibold text-foreground">{client.nif}</bdi>
              </div>
            ) : null}
            {client.city ? <div>{client.city}</div> : null}
          </div>
        </div>

        <ClientHeaderActions
          clientId={clientId}
          isArchived={isArchived}
          canWrite={canWrite}
          canArchive={canArchive}
          canCreateFile={canCreateFile}
        />
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">{t('detail.overviewTab')}</TabsTrigger>
          <TabsTrigger value="contacts">{t('detail.contactsTab')} ({contacts.length})</TabsTrigger>
          <TabsTrigger value="documents">{t('detail.documentsTab')}</TabsTrigger>
          <TabsTrigger value="files">{t('detail.filesTab')} ({clientFiles.length})</TabsTrigger>
        </TabsList>

        {/* Tab 1: Overview */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Identity Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('form.identitySection')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-muted-foreground">{t('form.legalForm')}:</span>
                  <span className="col-span-2 font-medium">
                    {client.legal_form ? tLegal(client.legal_form as Parameters<typeof tLegal>[0]) : '—'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-muted-foreground">{t('form.tradeRegisterNo')}:</span>
                  <span className="col-span-2 font-mono">{client.trade_register_no || '—'}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-muted-foreground">{t('form.nif')}:</span>
                  <span className="col-span-2 font-mono">{client.nif || '—'}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-muted-foreground">{t('form.nis')}:</span>
                  <span className="col-span-2 font-mono">{client.nis || '—'}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-muted-foreground">{t('form.taxArticle')}:</span>
                  <span className="col-span-2 font-mono">{client.tax_article || '—'}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-muted-foreground">{t('form.bankName')}:</span>
                  <span className="col-span-2">{client.bank_name || '—'}</span>
                </div>
              </CardContent>
            </Card>

            {/* Address & General Contact Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('form.addressSection')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-muted-foreground">{t('form.address')}:</span>
                  <span className="col-span-2">{client.address || '—'}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-muted-foreground">{t('form.city')}:</span>
                  <span className="col-span-2">{client.city || '—'}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-muted-foreground">{t('form.wilaya')}:</span>
                  <span className="col-span-2">{client.wilaya || '—'}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-muted-foreground">{t('form.phone')}:</span>
                  <span className="col-span-2" dir="ltr">{client.phone || '—'}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="text-muted-foreground">{t('form.email')}:</span>
                  <span className="col-span-2">{client.email || '—'}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Activity summary & notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('detail.filesTab')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted-foreground">
                <p>{t('detail.summaryFilesCount', { open: 0, closed: 0 })}</p>
                <p className="text-xs">{t('detail.m3Notice')}</p>
              </CardContent>
            </Card>

            {client.notes && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">{t('form.notesSection')}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm whitespace-pre-wrap text-muted-foreground">
                  {client.notes}
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* Tab 2: Contacts */}
        <TabsContent value="contacts">
          <ContactsManager
            clientId={clientId}
            contacts={contacts}
            canWrite={canWrite}
          />
        </TabsContent>

        {/* Tab 3: Documents */}
        <TabsContent value="documents">
          <DocumentList
            scope="client"
            firmId={firmId}
            clientId={clientId}
            checklist={clientChecklist}
            otherDocuments={otherClientDocs}
            documentTypes={documentTypes}
            allVersionsByDocId={clientVersionsByDocId}
            canUpload={canUploadDocs}
            canVerify={canVerifyDocs}
            canDelete={canDeleteDocs}
            canRead={canReadDocs}
            contextPath={`/clients/${clientId}`}
          />
        </TabsContent>

        {/* Tab 4: Files */}
        <TabsContent value="files">
          <ClientFilesTab
            clientId={clientId}
            files={clientFiles}
            canCreateFile={canCreateFile}
            isArchived={isArchived}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
