'use server';

import { revalidatePath } from 'next/cache';
import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getErrorMessageKey, type ActionResult } from '@/lib/errors';
import {
  confirmIncompleteSchema,
  lodgeDeclarationSchema,
  declarationNotesSchema,
} from '@/lib/validation/files';

export async function startDeclarationAction(fileId: string): Promise<ActionResult> {
  const t = await getTranslations();
  const supabase = await createClient();

  const { error } = await supabase.rpc('start_declaration', {
    p_file_id: fileId,
  });

  if (error) {
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function markReadyToLodgeAction(
  fileId: string,
  confirmIncomplete: boolean = false,
  reason?: string,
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
    if (error.message?.includes('checklist_incomplete')) {
      return { ok: false, error: t('errors.rpc.checklist_incomplete') };
    }
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function markDeclarationLodgedAction(
  fileId: string,
  data: unknown,
): Promise<ActionResult> {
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
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function updateDeclarationNotesAction(
  fileId: string,
  data: unknown,
): Promise<ActionResult> {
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
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  return { ok: true, data: undefined };
}
