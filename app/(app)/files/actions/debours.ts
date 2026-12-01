'use server';

import { revalidatePath } from 'next/cache';
import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getErrorMessageKey, type ActionResult } from '@/lib/errors';
import { deboursSchema } from '@/lib/validation/files';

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
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  return { ok: true, data: undefined };
}

export async function updateDeboursAction(
  deboursId: string,
  data: unknown,
): Promise<ActionResult> {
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
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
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
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${deb.file_id}`);
  return { ok: true, data: undefined };
}
