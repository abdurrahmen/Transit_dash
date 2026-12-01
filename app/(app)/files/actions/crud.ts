'use server';

import { revalidatePath } from 'next/cache';
import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getErrorMessageKey, type ActionResult } from '@/lib/errors';
import {
  createFileSchema,
  updateFileShipmentSchema,
  updateFileBankSchema,
  updateFileCustomsSchema,
} from '@/lib/validation/files';

export async function createFileAction(
  formData: unknown,
): Promise<ActionResult<{ id: string; number: string }>> {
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

async function checkFileConcurrency(
  supabase: Awaited<ReturnType<typeof createClient>>,
  fileId: string,
  currentUpdatedAt: string,
  t: Awaited<ReturnType<typeof getTranslations>>,
): Promise<string | null> {
  const { data: existing, error } = await supabase
    .from('shipping_files')
    .select('updated_at')
    .eq('id', fileId)
    .single();

  if (error || !existing) {
    return t('errors.rpc.not_found');
  }
  if (existing.updated_at !== currentUpdatedAt) {
    return t('files.errors.conflict');
  }
  return null;
}

export async function updateFileShipmentAction(
  fileId: string,
  currentUpdatedAt: string,
  data: unknown,
): Promise<ActionResult> {
  const t = await getTranslations();
  const parsed = updateFileShipmentSchema.safeParse(data);
  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();
  const guardError = await checkFileConcurrency(supabase, fileId, currentUpdatedAt, t);
  if (guardError) {
    return { ok: false, error: guardError };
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
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function updateFileBankAction(
  fileId: string,
  currentUpdatedAt: string,
  data: unknown,
): Promise<ActionResult> {
  const t = await getTranslations();
  const parsed = updateFileBankSchema.safeParse(data);
  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();
  const guardError = await checkFileConcurrency(supabase, fileId, currentUpdatedAt, t);
  if (guardError) {
    return { ok: false, error: guardError };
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
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function updateFileCustomsAction(
  fileId: string,
  currentUpdatedAt: string,
  data: unknown,
): Promise<ActionResult> {
  const t = await getTranslations();
  const parsed = updateFileCustomsSchema.safeParse(data);
  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();
  const guardError = await checkFileConcurrency(supabase, fileId, currentUpdatedAt, t);
  if (guardError) {
    return { ok: false, error: guardError };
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
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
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
