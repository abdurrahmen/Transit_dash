'use server';

import { revalidatePath } from 'next/cache';
import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getErrorMessageKey, type ActionResult } from '@/lib/errors';
import { containerSchema } from '@/lib/validation/files';

export async function addContainerAction(fileId: string, data: unknown): Promise<ActionResult> {
  const t = await getTranslations();
  const parsed = containerSchema.safeParse(data);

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
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  return { ok: true, data: undefined };
}

export async function updateContainerAction(
  containerId: string,
  data: unknown,
): Promise<ActionResult> {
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
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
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
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${cont.file_id}`);
  return { ok: true, data: undefined };
}
