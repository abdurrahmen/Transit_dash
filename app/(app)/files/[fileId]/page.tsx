import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getContext, can } from '@/lib/auth/context';
import { getRules } from '@/lib/domain/rules.server';
import { FileDetailView, ShippingFileDetail, DeadlineItem } from '@/components/files/file-detail-view';
import type { TimelineEvent } from '@/components/files/timeline-feed';
import type { AssigneeOption } from '@/components/files/file-header-actions';
import type { ContainerRow } from '@/components/files/containers-manager';
import type { FileNoteItem } from '@/components/files/notes-thread';
import type { ChecklistRowItem, OtherDocumentItem } from '@/components/documents/document-list';
import type { DocTypeOption } from '@/components/documents/add-document-dialog';
import type { VersionInfo } from '@/components/documents/versions-popover';
import type { DeboursItem } from '@/lib/domain/debours';

interface FileDetailPageProps {
  params: Promise<{
    fileId: string;
  }>;
}

export default async function FileDetailPage({ params }: FileDetailPageProps) {
  const { fileId } = await params;
  const context = await getContext();
  const supabase = await createClient();

  // 1. Fetch file with client, assignee, creator, family
  const { data: file, error: fileErr } = await supabase
    .from('shipping_files')
    .select(`
      id,
      firm_id,
      number,
      client_id,
      product_family_id,
      goods_description,
      client_reference,
      assigned_to,
      created_by,
      status,
      stage,
      closed_at,
      cancelled_at,
      cancel_reason,
      bill_of_lading_no,
      shipping_line,
      vessel_name,
      loading_port,
      discharge_port,
      origin_country,
      incoterm,
      expected_arrival_on,
      arrived_on,
      domiciliation_ref,
      domiciliation_bank,
      invoice_no,
      invoice_amount,
      invoice_currency,
      delivery_order_no,
      delivery_order_received_on,
      declaration_status,
      declaration_no,
      declaration_lodged_on,
      declaration_lodged_by,
      declaration_notes,
      customs_channel,
      channel_recorded_on,
      inspection_on,
      duties_settled_on,
      released_on,
      removed_on,
      delivered_on,
      search_text,
      created_at,
      updated_at,
      clients:client_id (
        id,
        name,
        legal_form,
        trade_register_no,
        nif,
        nis,
        tax_article,
        address,
        city,
        wilaya,
        phone,
        email,
        bank_name
      ),
      product_families:product_family_id (name)
    `)
    .eq('id', fileId)
    .single();

  if (fileErr || !file) {
    console.error('[FileDetailPage Error]', {
      fileId,
      code: fileErr?.code,
      message: fileErr?.message,
      details: fileErr?.details,
      hint: fileErr?.hint,
      hasFile: !!file,
    });
    notFound();
  }

  // 1b. Fetch firm details for customs declaration
  const { data: firmData } = await supabase
    .from('firms')
    .select('id, name, address, city, phone, email, licence_reference')
    .eq('id', file.firm_id)
    .maybeSingle();

  // 2. Fetch deadlines for this file
  const { data: deadlines } = await supabase
    .from('file_deadlines')
    .select('firm_id, file_id, kind, authorisation_id, due_on, days_left, severity')
    .eq('file_id', fileId)
    .order('due_on');

  // 3. Fetch containers
  const { data: containers } = await supabase
    .from('file_containers')
    .select('id, firm_id, file_id, container_no, container_type, seal_no, weight_kg, notes, created_at, updated_at')
    .eq('file_id', fileId)
    .order('created_at');

  // 3b. Fetch debours
  let debours: DeboursItem[] = [];
  try {
    const { data: deboursData, error: deboursErr } = await supabase
      .from('file_debours')
      .select('id, firm_id, file_id, category, description, amount_dzd, receipt_no, paid_by, paid_on, status, notes, created_at, updated_at')
      .eq('file_id', fileId)
      .order('paid_on', { ascending: false, nullsFirst: false });

    if (!deboursErr && deboursData) {
      debours = deboursData as unknown as DeboursItem[];
    }
  } catch {
    debours = [];
  }

  // 4. Fetch notes
  const { data: rawNotes } = await supabase
    .from('file_notes')
    .select(`
      id,
      body,
      created_at,
      created_by
    `)
    .eq('file_id', fileId)
    .order('created_at', { ascending: false });

  // 5. Fetch stage history
  const { data: stageHistory } = await supabase
    .from('file_stage_history')
    .select(`
      id,
      from_stage,
      to_stage,
      note,
      changed_at,
      changed_by
    `)
    .eq('file_id', fileId)
    .order('changed_at', { ascending: false });

  // 6. Fetch active team members for assignee dialogs
  const { data: members } = await supabase
    .from('team_members')
    .select('user_id, full_name, status')
    .eq('status', 'active');

  const assignees: AssigneeOption[] = (members || []).map((m) => ({
    userId: m.user_id,
    name: m.full_name,
  }));

  // Resolve user profile names for file creator, assignee, note authors, and stage changers
  const userIds = Array.from(
    new Set(
      [
        file.assigned_to,
        file.created_by,
        file.declaration_lodged_by,
        ...(rawNotes || []).map((n) => n.created_by),
        ...(stageHistory || []).map((sh) => sh.changed_by),
      ].filter(Boolean) as string[]
    )
  );

  const { data: userProfiles } = userIds.length > 0
    ? await supabase.from('profiles').select('id, full_name').in('id', userIds)
    : { data: [] };

  const userNameMap = new Map((userProfiles || []).map((p) => [p.id, p.full_name]));

  // Build timeline events
  const timelineEvents: TimelineEvent[] = [];

  // File creation event
  timelineEvents.push({
    id: `creation-${file.id}`,
    type: 'created',
    timestamp: file.created_at,
    actor_name: file.created_by ? userNameMap.get(file.created_by) || null : null,
  });

  // Stage changes
  (stageHistory || []).forEach((sh) => {
    timelineEvents.push({
      id: `sh-${sh.id}`,
      type: 'stage_change',
      timestamp: sh.changed_at,
      actor_name: sh.changed_by ? userNameMap.get(sh.changed_by) || null : null,
      from_stage: sh.from_stage,
      to_stage: sh.to_stage,
      note: sh.note,
    });
  });

  // Notes
  (rawNotes || []).forEach((n) => {
    timelineEvents.push({
      id: `note-${n.id}`,
      type: 'note',
      timestamp: n.created_at,
      actor_name: n.created_by ? userNameMap.get(n.created_by) || null : null,
      body: n.body,
    });
  });

  // Delivery order
  if (file.delivery_order_received_on && file.delivery_order_no) {
    timelineEvents.push({
      id: `bad-${file.id}`,
      type: 'delivery_order',
      timestamp: `${file.delivery_order_received_on}T12:00:00Z`,
      number: file.delivery_order_no,
    });
  }

  // Declaration lodged
  if (file.declaration_status === 'lodged' && file.declaration_lodged_on) {
    timelineEvents.push({
      id: `decl-${file.id}`,
      type: 'declaration_lodged',
      timestamp: `${file.declaration_lodged_on}T12:00:00Z`,
      number: file.declaration_no,
    });
  }

  // Customs channel
  if (file.customs_channel && file.channel_recorded_on) {
    timelineEvents.push({
      id: `chan-${file.id}`,
      type: 'channel',
      timestamp: `${file.channel_recorded_on}T12:00:00Z`,
      channel: file.customs_channel,
    });
  }

  const notesList: FileNoteItem[] = (rawNotes || []).map((n) => ({
    id: n.id,
    body: n.body,
    created_at: n.created_at,
    created_by: n.created_by,
    creator_name: n.created_by ? userNameMap.get(n.created_by) || null : null,
  }));

  const lodgedByName = file.declaration_lodged_by
    ? userNameMap.get(file.declaration_lodged_by) || null
    : null;

  const rawClient = file.clients as unknown as {
    name: string;
    nif?: string | null;
    phone?: string | null;
    legal_form?: string | null;
    trade_register_no?: string | null;
    nis?: string | null;
    tax_article?: string | null;
    address?: string | null;
    city?: string | null;
    wilaya?: string | null;
  } | null;

  const fileDetail: ShippingFileDetail = {
    ...file,
    client_name: rawClient?.name || 'Client',
    client_nif: rawClient?.nif || null,
    client_phone: rawClient?.phone || null,
    client_legal_form: rawClient?.legal_form || null,
    client_trade_register_no: rawClient?.trade_register_no || null,
    client_nis: rawClient?.nis || null,
    client_tax_article: rawClient?.tax_article || null,
    client_address: rawClient?.address || null,
    client_city: rawClient?.city || null,
    client_wilaya: rawClient?.wilaya || null,
    assignee_name: file.assigned_to ? userNameMap.get(file.assigned_to) || null : null,
    creator_name: file.created_by ? userNameMap.get(file.created_by) || null : null,
    product_family_name: (file.product_families as unknown as { name: string } | null)?.name || null,
    lodged_by_name: lodgedByName,
    firm_licence_reference: firmData?.licence_reference || null,
    firm_address: firmData?.address || null,
    firm_city: firmData?.city || null,
    firm_phone: firmData?.phone || null,
  };

  const canUpdate = can(context, 'files.update');
  const canChangeStage = can(context, 'files.change_stage');
  const canAssign = can(context, 'files.assign');
  const canClose = can(context, 'files.close');
  const canCancel = can(context, 'files.cancel');
  const canSign = context?.can_sign ?? false;
  const canPrepareDeclarations = can(context, 'declarations.prepare');
  const canSignDeclarations = can(context, 'declarations.sign');
  const canUploadDocs = can(context, 'documents.upload');
  const canVerifyDocs = can(context, 'documents.verify');
  const canDeleteDocs = can(context, 'documents.delete');
  const canReadDocs = can(context, 'documents.read');

  // 6. Fetch document checklist for this file
  const { data: checklistRows } = await supabase
    .from('file_checklist')
    .select(
      'file_id, document_type_id, document_id, status, document_type_name, document_type_scope, document_type_sort, version_id, version_no, original_name, size_bytes, uploaded_at, uploaded_by, uploader_name, rejected_reason'
    )
    .eq('file_id', fileId)
    .order('document_type_sort', { ascending: true });

  const checklist: ChecklistRowItem[] = (checklistRows || []).map((r) => ({
    file_id: r.file_id,
    document_type_id: r.document_type_id,
    document_id: r.document_id,
    status: r.status as 'missing' | 'pending' | 'verified' | 'rejected',
    document_type_name: r.document_type_name,
    document_type_scope: r.document_type_scope as 'file' | 'client',
    document_type_sort: r.document_type_sort,
    version_id: r.version_id,
    version_no: r.version_no,
    original_name: r.original_name,
    size_bytes: r.size_bytes,
    uploaded_at: r.uploaded_at,
    uploaded_by: r.uploaded_by,
    uploader_name: r.uploader_name,
    rejected_reason: r.rejected_reason,
  }));

  const checklistDocTypeIds = checklist.map((c) => c.document_type_id);

  // 7. Fetch other documents for this file
  const { data: rawOtherDocs } = await supabase
    .from('documents')
    .select(`
      id,
      client_id,
      file_id,
      document_type_id,
      title,
      current_version_id,
      document_types (name),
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
    .eq('file_id', fileId)
    .is('deleted_at', null);

  const otherDocsFiltered = (rawOtherDocs || []).filter(
    (d) => !checklistDocTypeIds.includes(d.document_type_id)
  );

  const otherUploaderIds = new Set<string>();
  otherDocsFiltered.forEach((d) => {
    const v = d.document_versions as unknown as { uploaded_by?: string } | null;
    if (v?.uploaded_by) otherUploaderIds.add(v.uploaded_by);
  });

  const { data: uploaderProfiles } = otherUploaderIds.size > 0
    ? await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', Array.from(otherUploaderIds))
    : { data: [] };

  const uploaderMap = new Map<string, string>();
  (uploaderProfiles || []).forEach((p) => uploaderMap.set(p.id, p.full_name));

  const otherDocuments: OtherDocumentItem[] = otherDocsFiltered.map((d) => {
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
      file_id: d.file_id,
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
      uploader_name: v?.uploaded_by ? uploaderMap.get(v.uploaded_by) || null : null,
      rejected_reason: v?.rejected_reason || null,
    };
  });

  // 8. Fetch all versions for all documents attached to this file
  const allDocIds = [
    ...checklist.map((c) => c.document_id).filter(Boolean),
    ...otherDocuments.map((d) => d.id),
  ] as string[];

  const allVersionsByDocId: Record<string, VersionInfo[]> = {};
  if (allDocIds.length > 0) {
    const { data: versionsData } = await supabase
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
      .in('document_id', allDocIds)
      .order('version_no', { ascending: false });

    (versionsData || []).forEach((v) => {
      const p = v.profiles as unknown as { full_name?: string } | null;
      if (!allVersionsByDocId[v.document_id]) {
        allVersionsByDocId[v.document_id] = [];
      }
      allVersionsByDocId[v.document_id].push({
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

  // 9. Fetch active document types
  const { data: rawDocTypes } = await supabase
    .from('document_types')
    .select('id, name, scope')
    .eq('firm_id', file.firm_id)
    .is('archived_at', null)
    .order('sort');

  const documentTypes: DocTypeOption[] = (rawDocTypes || []).map((t) => ({
    id: t.id,
    name: t.name,
    scope: t.scope as 'file' | 'client',
  }));

  // 10. Fetch authorisations for this file
  const canWriteAuthorisations = can(context, 'authorisations.write');

  const { data: rawFileAuthorisations } = await supabase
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
      document:documents!authorisations_document_id_fkey(
        id,
        current_version_id,
        current_version:document_versions!documents_current_version_fkey(original_name)
      )
    `)
    .eq('file_id', fileId)
    .order('created_at', { ascending: false });

  const fileAuthorisations = (rawFileAuthorisations || []).map((row) => {
    const docObj = Array.isArray(row.document) ? row.document[0] : row.document;
    const currentVersionObj = docObj && (Array.isArray(docObj.current_version) ? docObj.current_version[0] : docObj.current_version);

    return {
      id: row.id,
      firm_id: row.firm_id,
      client_id: row.client_id,
      file_id: row.file_id,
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
      document: docObj
        ? {
            id: docObj.id,
            current_version_id: docObj.current_version_id,
            original_name: currentVersionObj?.original_name || null,
          }
        : null,
    };
  });

  // 11. Fetch clients for authorisations sheet
  const { data: clientsData } = await supabase
    .from('clients')
    .select('id, name')
    .eq('firm_id', file.firm_id)
    .is('archived_at', null)
    .order('name');

  const clientsList = (clientsData || []).map((c) => ({
    id: c.id,
    name: c.name,
  }));

  // 12. Fetch open files for this client (for sheet file selector)
  const { data: clientFilesData } = await supabase
    .from('shipping_files')
    .select('id, number, client_id, status')
    .eq('client_id', file.client_id)
    .eq('status', 'open')
    .order('number');

  const clientOpenFiles = (clientFilesData || []).map((f) => ({
    id: f.id,
    number: f.number,
    client_id: f.client_id,
    status: f.status,
  }));

  // 13. Fetch document type ID for 'Autorisation ou certificat'
  const { data: authDocTypeData } = await supabase
    .from('document_types')
    .select('id')
    .eq('firm_id', file.firm_id)
    .eq('name', 'Autorisation ou certificat')
    .is('archived_at', null)
    .maybeSingle();

  const authDocTypeId = authDocTypeData?.id;

  const rules = await getRules();
  const warningDays = rules.authorisation_warning_days;

  return (
    <FileDetailView
      file={fileDetail}
      deadlines={(deadlines as DeadlineItem[]) || []}
      containers={(containers as ContainerRow[]) || []}
      debours={debours}
      notes={notesList}
      timelineEvents={timelineEvents}
      assignees={assignees}
      canUpdate={canUpdate}
      canChangeStage={canChangeStage}
      canAssign={canAssign}
      canClose={canClose}
      canCancel={canCancel}
      canSign={canSign}
      canPrepareDeclarations={canPrepareDeclarations}
      canSignDeclarations={canSignDeclarations}
      badRequiredRule={rules.bad_required_before_declaration}
      badRequiredFrom={rules.bad_required_from}
      undeclaredMayPrepare={rules.undeclared_may_prepare}
      checklist={checklist}
      otherDocuments={otherDocuments}
      documentTypes={documentTypes}
      allVersionsByDocId={allVersionsByDocId}
      canUploadDocs={canUploadDocs}
      canVerifyDocs={canVerifyDocs}
      canDeleteDocs={canDeleteDocs}
      canReadDocs={canReadDocs}
      authorisations={fileAuthorisations}
      clientsList={clientsList}
      clientOpenFiles={clientOpenFiles}
      authDocTypeId={authDocTypeId}
      warningDays={warningDays}
      canWriteAuthorisations={canWriteAuthorisations}
      canReadAudit={can(context, 'audit.read')}
      firmName={context?.firm?.name}
    />
  );
}
