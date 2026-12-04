'use server';

import { revalidatePath } from 'next/cache';
import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getErrorMessageKey, type ActionResult } from '@/lib/errors';
import {
  changeStageSchema,
  assignFilesSchema,
  deliveryOrderSchema,
  channelSchema,
  cancelFileSchema,
} from '@/lib/validation/files';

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
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function assignFilesAction(
  fileIds: string[],
  assigneeId?: string | null,
): Promise<ActionResult> {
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
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
  }

  for (const id of fileIds) {
    revalidatePath(`/files/${id}`);
  }
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function recordDeliveryOrderAction(
  fileId: string,
  data: unknown,
): Promise<ActionResult> {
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
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
  return { ok: true, data: undefined };
}

export async function recordChannelResultAction(
  fileId: string,
  data: unknown,
): Promise<ActionResult> {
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
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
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
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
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
    return { ok: false, error: t(getErrorMessageKey(error) as Parameters<typeof t>[0]) };
  }

  revalidatePath(`/files/${fileId}`);
  revalidatePath('/files');
  return { ok: true, data: undefined };
}
