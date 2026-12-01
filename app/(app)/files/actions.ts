'use server';

import { revalidatePath } from 'next/cache';
import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getErrorMessageKey, type ActionResult } from '@/lib/errors';
import { todayDz } from '@/lib/format';
import { buildSearchPattern } from '@/lib/search';
import type { Database } from '@/types/database';
import {
  createFileSchema,
  updateFileShipmentSchema,
  updateFileBankSchema,
  updateFileCustomsSchema,
  containerSchema,
  fileNoteSchema,
  changeStageSchema,
  deliveryOrderSchema,
  channelSchema,
  cancelFileSchema,
  assignFilesSchema,
  lodgeDeclarationSchema,
  confirmIncompleteSchema,
  declarationNotesSchema,
  deboursSchema,
} from '@/lib/validation/files';

export async function createFileAction(formData: unknown): Promise<ActionResult<{ id: string; number: string }>> {
  const t = await getTranslations();
  const parsed = createFileSchema.safeParse(formData);

  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('create_file', {
    p_client_id: parsed.data.clientId,
    p_product_family_id: parsed.data.productFamilyId,
    p_goods_description: parsed.data.goodsDescription,
    p_assigned_to: parsed.data.assignedTo || null,
    p_stage: parsed.data.stage,
    p_client_reference: parsed.data.clientReference || null,
  });

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath('/files');
  return { ok: true, data: data as { id: string; number: string } };
}

export async function updateFileShipmentAction(
  fileId: string,
  currentUpdatedAt: string,
  data: unknown
): Promise<ActionResult> {
  const t = await getTranslations();
  const parsed = updateFileShipmentSchema.safeParse(data);

  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();

  // Optimistic concurrency check
  const { data: existing, error: fetchErr } = await supabase
    .from('shipping_files')
    .select('updated_at')
    .eq('id', fileId)
    .single();

  if (fetchErr || !existing) {
    return { ok: false, error: t('errors.rpc.not_found') };
  }

  if (existing.updated_at !== currentUpdatedAt) {
    return { ok: false, error: t('files.errors.conflict') };
  }

  const { error } = await supabase
    .from('shipping_files')
    .update({
      bill_of_lading_no: parsed.data.billOfLadingNo || null,
      shipping_line: parsed.data.shippingLine || null,
      vessel_name: parsed.data.vesselName || null,
      loading_port: parsed.data.loadingPort || null,
      discharge_port: parsed.data.dischargePort || null,
      origin_country: parsed.data.originCountry || null,
      incoterm: parsed.data.incoterm || null,
      expected_arrival_on: parsed.data.expectedArrivalOn || null,
      arrived_on: parsed.data.arrivedOn || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', fileId);

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function updateFileBankAction(
  fileId: string,
  currentUpdatedAt: string,
  data: unknown
): Promise<ActionResult> {
  const t = await getTranslations();
  const parsed = updateFileBankSchema.safeParse(data);

  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();

  const { data: existing, error: fetchErr } = await supabase
    .from('shipping_files')
    .select('updated_at')
    .eq('id', fileId)
    .single();

  if (fetchErr || !existing) {
    return { ok: false, error: t('errors.rpc.not_found') };
  }

  if (existing.updated_at !== currentUpdatedAt) {
    return { ok: false, error: t('files.errors.conflict') };
  }

  const { error } = await supabase
    .from('shipping_files')
    .update({
      domiciliation_ref: parsed.data.domiciliationRef || null,
      domiciliation_bank: parsed.data.domiciliationBank || null,
      invoice_no: parsed.data.invoiceNo || null,
      invoice_amount: parsed.data.invoiceAmount ?? null,
      invoice_currency: parsed.data.invoiceCurrency || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', fileId);

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function updateFileCustomsAction(
  fileId: string,
  currentUpdatedAt: string,
  data: unknown
): Promise<ActionResult> {
  const t = await getTranslations();
  const parsed = updateFileCustomsSchema.safeParse(data);

  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();

  const { data: existing, error: fetchErr } = await supabase
    .from('shipping_files')
    .select('updated_at')
    .eq('id', fileId)
    .single();

  if (fetchErr || !existing) {
    return { ok: false, error: t('errors.rpc.not_found') };
  }

  if (existing.updated_at !== currentUpdatedAt) {
    return { ok: false, error: t('files.errors.conflict') };
  }

  const { error } = await supabase
    .from('shipping_files')
    .update({
      declaration_notes: parsed.data.declarationNotes || null,
      inspection_on: parsed.data.inspectionOn || null,
      duties_settled_on: parsed.data.dutiesSettledOn || null,
      released_on: parsed.data.releasedOn || null,
      removed_on: parsed.data.removedOn || null,
      delivered_on: parsed.data.deliveredOn || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', fileId);

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function changeStageAction(fileId: string, data: unknown): Promise<ActionResult> {
  const t = await getTranslations();
  const parsed = changeStageSchema.safeParse(data);

  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc('change_stage', {
    p_file_id: fileId,
    p_to_stage: parsed.data.toStage,
    p_note: parsed.data.note || null,
  });

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function assignFilesAction(fileIds: string[], assigneeId?: string | null): Promise<ActionResult> {
  const t = await getTranslations();
  const parsed = assignFilesSchema.safeParse({ fileIds, assignee: assigneeId });

  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc('assign_files', {
    p_file_ids: parsed.data.fileIds,
    p_assignee: parsed.data.assignee || null,
  });

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  for (const id of fileIds) {
    revalidatePath(`/files/${id}`);
  }
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function recordDeliveryOrderAction(fileId: string, data: unknown): Promise<ActionResult> {
  const t = await getTranslations();
  const parsed = deliveryOrderSchema.safeParse(data);

  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc('record_delivery_order', {
    p_file_id: fileId,
    p_number: parsed.data.number,
    p_received_on: parsed.data.receivedOn,
  });

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function recordChannelResultAction(fileId: string, data: unknown): Promise<ActionResult> {
  const t = await getTranslations();
  const parsed = channelSchema.safeParse(data);

  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc('record_channel_result', {
    p_file_id: fileId,
    p_channel: parsed.data.channel,
    p_inspection_on: parsed.data.inspectionOn || null,
  });

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function closeFileAction(fileId: string): Promise<ActionResult> {
  const t = await getTranslations();
  const supabase = await createClient();
  const { error } = await supabase.rpc('close_file', {
    p_file_id: fileId,
  });

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function cancelFileAction(fileId: string, data: unknown): Promise<ActionResult> {
  const t = await getTranslations();
  const parsed = cancelFileSchema.safeParse(data);

  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc('cancel_file', {
    p_file_id: fileId,
    p_reason: parsed.data.reason,
  });

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function addContainerAction(fileId: string, data: unknown): Promise<ActionResult> {
  const t = await getTranslations();
  const parsed = containerSchema.safeParse(data);

  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();
  // Get file's firm_id
  const { data: file, error: fErr } = await supabase
    .from('shipping_files')
    .select('firm_id')
    .eq('id', fileId)
    .single();

  if (fErr || !file) {
    return { ok: false, error: t('errors.rpc.not_found') };
  }

  const { error } = await supabase.from('file_containers').insert({
    firm_id: file.firm_id,
    file_id: fileId,
    container_no: parsed.data.containerNo,
    container_type: parsed.data.containerType || null,
    seal_no: parsed.data.sealNo || null,
    weight_kg: parsed.data.weightKg ?? null,
    notes: parsed.data.notes || null,
  });

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  return { ok: true, data: undefined };
}

export async function updateContainerAction(containerId: string, data: unknown): Promise<ActionResult> {
  const t = await getTranslations();
  const parsed = containerSchema.safeParse(data);

  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();
  const { data: cont, error: fErr } = await supabase
    .from('file_containers')
    .select('file_id')
    .eq('id', containerId)
    .single();

  if (fErr || !cont) {
    return { ok: false, error: t('errors.rpc.not_found') };
  }

  const { error } = await supabase
    .from('file_containers')
    .update({
      container_no: parsed.data.containerNo,
      container_type: parsed.data.containerType || null,
      seal_no: parsed.data.sealNo || null,
      weight_kg: parsed.data.weightKg ?? null,
      notes: parsed.data.notes || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', containerId);

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${cont.file_id}`);
  return { ok: true, data: undefined };
}

export async function deleteContainerAction(containerId: string): Promise<ActionResult> {
  const t = await getTranslations();
  const supabase = await createClient();
  const { data: cont, error: fErr } = await supabase
    .from('file_containers')
    .select('file_id')
    .eq('id', containerId)
    .single();

  if (fErr || !cont) {
    return { ok: false, error: t('errors.rpc.not_found') };
  }

  const { error } = await supabase
    .from('file_containers')
    .delete()
    .eq('id', containerId);

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${cont.file_id}`);
  return { ok: true, data: undefined };
}

export async function addNoteAction(fileId: string, data: unknown): Promise<ActionResult> {
  const t = await getTranslations();
  const parsed = fileNoteSchema.safeParse(data);

  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: t('errors.rpc.forbidden') };
  }

  const { data: file, error: fErr } = await supabase
    .from('shipping_files')
    .select('firm_id')
    .eq('id', fileId)
    .single();

  if (fErr || !file) {
    return { ok: false, error: t('errors.rpc.not_found') };
  }

  const { error } = await supabase.from('file_notes').insert({
    firm_id: file.firm_id,
    file_id: fileId,
    body: parsed.data.body,
    created_by: user.id,
  });

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  return { ok: true, data: undefined };
}

export async function createClientInlineAction(
  name: string,
  nif?: string,
): Promise<ActionResult<{ id: string; name: string; nif: string | null }>> {
  const t = await getTranslations();
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: t('errors.unauthorized') };
  }

  // Get caller's firm_id
  const { data: membership } = await supabase
    .from('memberships')
    .select('firm_id')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single();

  if (!membership) {
    return { ok: false, error: t('errors.unauthorized') };
  }

  const { data, error } = await supabase
    .from('clients')
    .insert({
      firm_id: membership.firm_id,
      name,
      nif: nif || null,
    })
    .select('id, name, nif')
    .single();

  if (error || !data) {
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
  }

  revalidatePath('/clients');
  return { ok: true, data };
}

export async function startDeclarationAction(fileId: string): Promise<ActionResult> {
  const t = await getTranslations();
  const supabase = await createClient();

  const { error } = await supabase.rpc('start_declaration', {
    p_file_id: fileId,
  });

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function markReadyToLodgeAction(
  fileId: string,
  confirmIncomplete: boolean = false,
  reason?: string
): Promise<ActionResult> {
  const t = await getTranslations();

  if (confirmIncomplete) {
    const parsed = confirmIncompleteSchema.safeParse({ reason });
    if (!parsed.success) {
      return { ok: false, error: t('errors.validation') };
    }
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc('mark_ready_to_lodge', {
    p_file_id: fileId,
    p_confirm_incomplete: confirmIncomplete,
    p_reason: reason || null,
  });

  if (error) {
    const errorKey = getErrorMessageKey(error);
    if (error.message?.includes('checklist_incomplete')) {
      return { ok: false, error: t('errors.rpc.checklist_incomplete') };
    }
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function markDeclarationLodgedAction(fileId: string, data: unknown): Promise<ActionResult> {
  const t = await getTranslations();
  const parsed = lodgeDeclarationSchema.safeParse(data);

  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc('mark_declaration_lodged', {
    p_file_id: fileId,
    p_declaration_no: parsed.data.declarationNo,
    p_lodged_on: parsed.data.lodgedOn,
  });

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function updateDeclarationNotesAction(fileId: string, data: unknown): Promise<ActionResult> {
  const t = await getTranslations();
  const parsed = declarationNotesSchema.safeParse(data);

  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();

  const { data: file, error: fErr } = await supabase
    .from('shipping_files')
    .select('id, status')
    .eq('id', fileId)
    .single();

  if (fErr || !file) {
    return { ok: false, error: t('errors.rpc.not_found') };
  }

  if (file.status !== 'open') {
    return { ok: false, error: t('errors.rpc.file_not_open') };
  }

  const { error } = await supabase
    .from('shipping_files')
    .update({
      declaration_notes: parsed.data.notes || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', fileId);

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  return { ok: true, data: undefined };
}

export interface FileFilters {
  view?: string;
  q?: string;
  stage?: string;
  assignee?: string;
  client?: string;
  channel?: string;
  deadline?: string;
}

export type ExportFilesCsvResult = ActionResult<{
  csv: string;
  filename: string;
  exported: number;
  total: number;
  truncated: boolean;
}>;

const CSV_EXPORT_PAGE_SIZE = 1000;
const CSV_EXPORT_MAX_ROWS = 5000;
const CSV_DETAILS_CHUNK_SIZE = 200;

export async function exportFilesCsvAction(
  filters: FileFilters = {},
): Promise<ExportFilesCsvResult> {
  const { getContext, can } = await import('@/lib/auth/context');
  const context = await getContext();

  if (!can(context, 'files.read_all')) {
    const tErrors = await getTranslations('errors');
    return { ok: false, error: tErrors('unauthorized') };
  }

  const supabase = await createClient();
  const t = await getTranslations();
  const tList = await getTranslations('files.list');
  const tStages = await getTranslations('files.stages');
  const tStatus = await getTranslations('files.status');
  const tDecl = await getTranslations('files.declarationStatus');
  const tChannel = await getTranslations('files.channel');

  const currentView = filters.view || 'open';

  const buildFilteredPageQuery = (includeCount: boolean) => {
    let query = supabase.from('file_list').select(
      'id, firm_id, number, stage, status, client_id, client_name, assigned_to, assignee_name, goods_description, arrived_on, declaration_status, customs_channel, next_deadline_on, next_deadline_kind, missing_count, updated_at, created_at, search_text',
      includeCount ? { count: 'exact' } : undefined,
    );

    if (currentView === 'mine') {
      if (context?.user?.id) {
        query = query.eq('assigned_to', context.user.id).eq('status', 'open');
      }
    } else if (currentView === 'attention') {
      query = query.eq('status', 'open').in('next_deadline_severity', ['overdue', 'soon']);
    } else if (currentView === 'closed') {
      query = query.in('status', ['closed', 'cancelled']);
    } else {
      query = query.eq('status', 'open');
    }

    const searchPattern = buildSearchPattern(filters.q);
    if (searchPattern) {
      query = query.ilike('search_text', searchPattern);
    }

    if (filters.stage && filters.stage !== 'all') {
      query = query.eq('stage', filters.stage as Database['public']['Enums']['stage_key']);
    }

    if (filters.assignee && filters.assignee !== 'all') {
      if (filters.assignee === 'me') {
        if (context?.user?.id) query = query.eq('assigned_to', context.user.id);
      } else if (filters.assignee === 'none') {
        query = query.is('assigned_to', null);
      } else {
        query = query.eq('assigned_to', filters.assignee);
      }
    }

    if (filters.client && filters.client !== 'all') {
      query = query.eq('client_id', filters.client);
    }

    if (filters.channel && filters.channel !== 'all') {
      if (filters.channel === 'none') {
        query = query.is('customs_channel', null);
      } else {
        query = query.eq('customs_channel', filters.channel as Database['public']['Enums']['customs_channel']);
      }
    }

    if (filters.deadline && filters.deadline !== 'all') {
      if (filters.deadline === 'none') {
        query = query.is('next_deadline_on', null);
      } else {
        query = query.eq('next_deadline_severity', filters.deadline as 'overdue' | 'soon' | 'ok');
      }
    }

    return query
      .order('updated_at', { ascending: false })
      .order('id', { ascending: true });
  };

  type FileListExportRow = Database['public']['Views']['file_list']['Row'];
  const fileListRows: FileListExportRow[] = [];
  let totalCount: number | null = null;

  for (let offset = 0; offset < CSV_EXPORT_MAX_ROWS; offset += CSV_EXPORT_PAGE_SIZE) {
    const to = Math.min(offset + CSV_EXPORT_PAGE_SIZE, CSV_EXPORT_MAX_ROWS) - 1;
    const { data: pageRows, count, error } = await buildFilteredPageQuery(offset === 0).range(
      offset,
      to,
    );

    if (error) {
      const errorKey = getErrorMessageKey(error);
      return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
    }

    if (offset === 0 && typeof count === 'number') {
      totalCount = count;
    }

    const batch = (pageRows ?? []) as FileListExportRow[];
    fileListRows.push(...batch);

    if (batch.length < CSV_EXPORT_PAGE_SIZE) {
      break;
    }
  }

  const exported = fileListRows.length;
  const total = totalCount ?? exported;
  const truncated = total > exported;
  const fileIds = fileListRows.map((f) => f.id);

  // Fetch extra fields from shipping_files in small chunks to stay well under URL limits and row caps
  const detailsMap = new Map<string, {
    bill_of_lading_no: string | null;
    delivery_order_no: string | null;
    delivery_order_received_on: string | null;
    declaration_no: string | null;
    product_family_name: string | null;
  }>();

  for (let i = 0; i < fileIds.length; i += CSV_DETAILS_CHUNK_SIZE) {
    const chunkIds = fileIds.slice(i, i + CSV_DETAILS_CHUNK_SIZE);
    const { data: details, error: detailsError } = await supabase
      .from('shipping_files')
      .select('id, bill_of_lading_no, delivery_order_no, delivery_order_received_on, declaration_no, product_families:product_family_id(name)')
      .in('id', chunkIds);

    if (detailsError) {
      const errorKey = getErrorMessageKey(detailsError);
      return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
    }

    for (const d of (details ?? []) as unknown as Array<{
      id: string;
      bill_of_lading_no: string | null;
      delivery_order_no: string | null;
      delivery_order_received_on: string | null;
      declaration_no: string | null;
      product_families: { name: string } | null;
    }>) {
      detailsMap.set(d.id, {
        bill_of_lading_no: d.bill_of_lading_no || null,
        delivery_order_no: d.delivery_order_no || null,
        delivery_order_received_on: d.delivery_order_received_on || null,
        declaration_no: d.declaration_no || null,
        product_family_name: d.product_families?.name || null,
      });
    }
  }

  const { buildFilesCsv } = await import('@/lib/format/csv');
  const { formatDate } = await import('@/lib/format/dates');

  const headers = [
    tList('number'),
    tList('client'),
    tList('description'),
    tList('productFamily'),
    tList('stage'),
    tList('status'),
    tList('assignee'),
    tList('billOfLading'),
    tList('arrivedOn'),
    tList('deliveryOrderNo'),
    tList('deliveryOrderDate'),
    tList('declarationStatus'),
    tList('declarationNo'),
    tList('channel'),
    tList('nextDeadline'),
    tList('missingDocs'),
    tList('createdOn'),
    tList('updatedOn'),
  ];

  const exportRows = fileListRows.map((f) => {
    const extra = detailsMap.get(f.id);
    let stageLabel: string = f.stage;
    try {
      stageLabel = tStages(f.stage as Parameters<typeof tStages>[0]);
    } catch {}

    let statusLabel: string = f.status;
    try {
      statusLabel = tStatus(f.status as Parameters<typeof tStatus>[0]);
    } catch {}

    let declLabel: string = f.declaration_status;
    try {
      declLabel = tDecl(f.declaration_status as Parameters<typeof tDecl>[0]);
    } catch {}

    let channelLabel = f.customs_channel || '—';
    if (f.customs_channel) {
      try {
        channelLabel = tChannel(f.customs_channel as Parameters<typeof tChannel>[0]);
      } catch {}
    }

    const nextDeadlineStr = f.next_deadline_on
      ? `${formatDate(f.next_deadline_on, 'short')}${f.next_deadline_kind ? ` (${f.next_deadline_kind})` : ''}`
      : '—';

    return {
      number: f.number,
      client: f.client_name || '—',
      goods_description: f.goods_description,
      product_family: extra?.product_family_name || '—',
      stage: stageLabel,
      status: statusLabel,
      assigned_to: f.assignee_name || '—',
      bill_of_lading: extra?.bill_of_lading_no || '—',
      arrived_on: f.arrived_on,
      delivery_order_no: extra?.delivery_order_no || '—',
      delivery_order_received_on: extra?.delivery_order_received_on || null,
      declaration_status: declLabel,
      declaration_no: extra?.declaration_no || '—',
      channel: channelLabel,
      next_deadline: nextDeadlineStr,
      missing_documents: f.missing_count ?? 0,
      created_at: f.created_at,
      updated_at: f.updated_at,
    };
  });

  const csvContent = buildFilesCsv(headers, exportRows);

  const filename = `files-${todayDz()}.csv`;

  return {
    ok: true,
    data: {
      csv: csvContent,
      filename,
      exported,
      total,
      truncated,
    },
  };
}

export async function addDeboursAction(fileId: string, data: unknown): Promise<ActionResult> {
  const t = await getTranslations();
  const parsed = deboursSchema.safeParse(data);

  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();
  const { data: file, error: fErr } = await supabase
    .from('shipping_files')
    .select('firm_id')
    .eq('id', fileId)
    .single();

  if (fErr || !file) {
    return { ok: false, error: t('errors.rpc.not_found') };
  }

  const { error } = await supabase.from('file_debours').insert({
    firm_id: file.firm_id,
    file_id: fileId,
    category: parsed.data.category,
    description: parsed.data.description,
    amount_dzd: parsed.data.amountDzd,
    receipt_no: parsed.data.receiptNo || null,
    paid_by: parsed.data.paidBy,
    paid_on: parsed.data.paidOn || null,
    status: parsed.data.status,
    notes: parsed.data.notes || null,
  });

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  return { ok: true, data: undefined };
}

export async function updateDeboursAction(deboursId: string, data: unknown): Promise<ActionResult> {
  const t = await getTranslations();
  const parsed = deboursSchema.safeParse(data);

  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();
  const { data: deb, error: fErr } = await supabase
    .from('file_debours')
    .select('file_id')
    .eq('id', deboursId)
    .single();

  if (fErr || !deb) {
    return { ok: false, error: t('errors.rpc.not_found') };
  }

  const { error } = await supabase
    .from('file_debours')
    .update({
      category: parsed.data.category,
      description: parsed.data.description,
      amount_dzd: parsed.data.amountDzd,
      receipt_no: parsed.data.receiptNo || null,
      paid_by: parsed.data.paidBy,
      paid_on: parsed.data.paidOn || null,
      status: parsed.data.status,
      notes: parsed.data.notes || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', deboursId);

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${deb.file_id}`);
  return { ok: true, data: undefined };
}

export async function deleteDeboursAction(deboursId: string): Promise<ActionResult> {
  const t = await getTranslations();
  const supabase = await createClient();
  const { data: deb, error: fErr } = await supabase
    .from('file_debours')
    .select('file_id')
    .eq('id', deboursId)
    .single();

  if (fErr || !deb) {
    return { ok: false, error: t('errors.rpc.not_found') };
  }

  const { error } = await supabase
    .from('file_debours')
    .delete()
    .eq('id', deboursId);

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${deb.file_id}`);
  return { ok: true, data: undefined };
}


