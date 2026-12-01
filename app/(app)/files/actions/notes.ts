'use server';

import { revalidatePath } from 'next/cache';
import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getErrorMessageKey, type ActionResult } from '@/lib/errors';
import { fileNoteSchema } from '@/lib/validation/files';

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
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  return { ok: true, data: undefined };
}
