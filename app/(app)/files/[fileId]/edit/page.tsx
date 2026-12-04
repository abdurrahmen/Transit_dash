import React from 'react';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { getContext, can } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';
import { NoPermission } from '@/components/ui/no-permission';
import { PageHeader } from '@/components/ui/page-header';
import { FileEditForm } from '@/components/files/file-edit-form';
import type { ShippingFileDetail } from '@/components/files/file-detail-view';

interface FileEditPageProps {
  params: Promise<{
    fileId: string;
  }>;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('files.edit');
  return { title: `${t('title')} · Transit DZ` };
}

export default async function FileEditPage(props: FileEditPageProps) {
  const context = await getContext();
  if (!can(context, 'files.update') || !context?.firm?.id) {
    return <NoPermission />;
  }

  const { fileId } = await props.params;
  const supabase = await createClient();

  const { data: file, error } = await supabase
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
      clients:client_id (name, nif),
      product_families:product_family_id (name)
    `)
    .eq('id', fileId)
    .single();

  if (error || !file) {
    notFound();
  }

  if (file.status !== 'open') {
    redirect(`/files/${fileId}`);
  }

  const userIds = [file.assigned_to, file.created_by].filter(Boolean) as string[];
  const { data: userProfiles } = userIds.length > 0
    ? await supabase.from('profiles').select('id, full_name').in('id', userIds)
    : { data: [] };
  const userMap = new Map((userProfiles || []).map((p) => [p.id, p.full_name]));

  const fileDetail: ShippingFileDetail = {
    ...file,
    client_name: (file.clients as unknown as { name: string; nif?: string | null } | null)?.name || 'Client',
    client_nif: (file.clients as unknown as { name: string; nif?: string | null } | null)?.nif,
    assignee_name: file.assigned_to ? userMap.get(file.assigned_to) || null : null,
    creator_name: file.created_by ? userMap.get(file.created_by) || null : null,
    product_family_name: (file.product_families as unknown as { name: string } | null)?.name,
  };

  const t = await getTranslations('files.edit');

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={`${file.number} — ${fileDetail.client_name}`}
      />
      <FileEditForm file={fileDetail} />
    </div>
  );
}
