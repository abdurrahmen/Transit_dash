'use server';

import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getContext, can } from '@/lib/auth/context';
import { getErrorMessageKey, type ActionResult } from '@/lib/errors';
import { formatDate, todayDz } from '@/lib/format';
import { buildFilesCsv } from '@/lib/format/csv';
import { buildSearchPattern } from '@/lib/search';
import type { Database } from '@/types/database';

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

interface ShippingFileExtra {
  bill_of_lading_no: string | null;
  delivery_order_no: string | null;
  delivery_order_received_on: string | null;
  declaration_no: string | null;
  product_family_name: string | null;
}

export async function exportFilesCsvAction(
  filters: FileFilters = {},
): Promise<ExportFilesCsvResult> {
  const context = await getContext();
  if (!can(context, 'files.read_all')) {
    const tErrors = await getTranslations('errors');
    return { ok: false, error: tErrors('unauthorized') };
  }

  const supabase = await createClient();
  const [t, tList, tStages, tStatus, tDecl, tChannel] = await Promise.all([
    getTranslations(),
    getTranslations('files.list'),
    getTranslations('files.stages'),
    getTranslations('files.status'),
    getTranslations('files.declarationStatus'),
    getTranslations('files.channel'),
  ]);

  const currentView = filters.view || 'open';
  const searchPattern = buildSearchPattern(filters.q);

  const buildFilteredPageQuery = (includeCount: boolean) => {
    let query = supabase.from('file_list').select(
      'id, firm_id, number, stage, status, client_id, client_name, assigned_to, assignee_name, goods_description, arrived_on, declaration_status, customs_channel, next_deadline_on, next_deadline_kind, missing_count, updated_at, created_at, search_text',
      includeCount ? { count: 'exact' } : undefined,
    );

    if (currentView === 'mine' && context?.user?.id) {
      query = query.eq('assigned_to', context.user.id).eq('status', 'open');
    } else if (currentView === 'attention') {
      query = query.eq('status', 'open').in('next_deadline_severity', ['overdue', 'soon']);
    } else if (currentView === 'closed') {
      query = query.in('status', ['closed', 'cancelled']);
    } else {
      query = query.eq('status', 'open');
    }

    if (searchPattern) query = query.ilike('search_text', searchPattern);
    if (filters.stage && filters.stage !== 'all') {
      query = query.eq('stage', filters.stage as Database['public']['Enums']['stage_key']);
    }
    if (filters.assignee && filters.assignee !== 'all') {
      if (filters.assignee === 'me' && context?.user?.id) {
        query = query.eq('assigned_to', context.user.id);
      } else if (filters.assignee === 'none') {
        query = query.is('assigned_to', null);
      } else {
        query = query.eq('assigned_to', filters.assignee);
      }
    }
    if (filters.client && filters.client !== 'all') query = query.eq('client_id', filters.client);
    if (filters.channel && filters.channel !== 'all') {
      query =
        filters.channel === 'none'
          ? query.is('customs_channel', null)
          : query.eq('customs_channel', filters.channel as Database['public']['Enums']['customs_channel']);
    }
    if (filters.deadline && filters.deadline !== 'all') {
      query =
        filters.deadline === 'none'
          ? query.is('next_deadline_on', null)
          : query.eq('next_deadline_severity', filters.deadline as 'overdue' | 'soon' | 'ok');
    }

    return query.order('updated_at', { ascending: false }).order('id', { ascending: true });
  };

  type FileListExportRow = Database['public']['Views']['file_list']['Row'];
  const fileListRows: FileListExportRow[] = [];
  let totalCount: number | null = null;

  for (let offset = 0; offset < CSV_EXPORT_MAX_ROWS; offset += CSV_EXPORT_PAGE_SIZE) {
    const to = Math.min(offset + CSV_EXPORT_PAGE_SIZE, CSV_EXPORT_MAX_ROWS) - 1;
    const { data: pageRows, count, error } = await buildFilteredPageQuery(offset === 0).range(offset, to);
    if (error) {
      return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
    }
    if (offset === 0 && typeof count === 'number') totalCount = count;
    const batch = (pageRows ?? []) as FileListExportRow[];
    fileListRows.push(...batch);
    if (batch.length < CSV_EXPORT_PAGE_SIZE) break;
  }

  const exported = fileListRows.length;
  const total = totalCount ?? exported;
  const truncated = total > exported;
  const fileIds = fileListRows.map((f) => f.id);
  const detailsMap = new Map<string, ShippingFileExtra>();

  for (let i = 0; i < fileIds.length; i += CSV_DETAILS_CHUNK_SIZE) {
    const chunkIds = fileIds.slice(i, i + CSV_DETAILS_CHUNK_SIZE);
    const { data: details, error: detailsError } = await supabase
      .from('shipping_files')
      .select('id, bill_of_lading_no, delivery_order_no, delivery_order_received_on, declaration_no, product_families:product_family_id(name)')
      .in('id', chunkIds);

    if (detailsError) {
      return { ok: false, error: t(getErrorMessageKey(detailsError) as Parameters<typeof t>[0]) };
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

  const safeTranslate = <TKey extends string>(fn: (k: TKey) => string, key: string) => {
    try {
      return fn(key as TKey);
    } catch {
      return key;
    }
  };

  const headers = [
    tList('number'), tList('client'), tList('description'), tList('productFamily'),
    tList('stage'), tList('status'), tList('assignee'), tList('billOfLading'),
    tList('arrivedOn'), tList('deliveryOrderNo'), tList('deliveryOrderDate'),
    tList('declarationStatus'), tList('declarationNo'), tList('channel'),
    tList('nextDeadline'), tList('missingDocs'), tList('createdOn'), tList('updatedOn'),
  ];

  const exportRows = fileListRows.map((f) => {
    const extra = detailsMap.get(f.id);
    const nextDeadlineStr = f.next_deadline_on
      ? `${formatDate(f.next_deadline_on, 'short')}${f.next_deadline_kind ? ` (${f.next_deadline_kind})` : ''}`
      : '—';

    return {
      number: f.number,
      client: f.client_name || '—',
      goods_description: f.goods_description,
      product_family: extra?.product_family_name || '—',
      stage: safeTranslate(tStages, f.stage),
      status: safeTranslate(tStatus, f.status),
      assigned_to: f.assignee_name || '—',
      bill_of_lading: extra?.bill_of_lading_no || '—',
      arrived_on: f.arrived_on,
      delivery_order_no: extra?.delivery_order_no || '—',
      delivery_order_received_on: extra?.delivery_order_received_on || null,
      declaration_status: safeTranslate(tDecl, f.declaration_status),
      declaration_no: extra?.declaration_no || '—',
      channel: f.customs_channel ? safeTranslate(tChannel, f.customs_channel) : '—',
      next_deadline: nextDeadlineStr,
      missing_documents: f.missing_count ?? 0,
      created_at: f.created_at,
      updated_at: f.updated_at,
    };
  });

  return {
    ok: true,
    data: {
      csv: buildFilesCsv(headers, exportRows),
      filename: `files-${todayDz()}.csv`,
      exported,
      total,
      truncated,
    },
  };
}
