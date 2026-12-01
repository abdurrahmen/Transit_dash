'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getTranslations } from 'next-intl/server';
import { getErrorMessageKey, type ActionResult } from '@/lib/errors';

/**
 * Server action to mark notifications as read.
 * If id is omitted or null, marks all caller's notifications as read.
 */
export async function markNotificationsReadAction(
  id?: string | null,
): Promise<ActionResult> {
  const t = await getTranslations();
  const supabase = await createClient();

  const { error } = await supabase.rpc('mark_notifications_read', {
    p_ids: id ? [id] : null,
  });

  if (error) {
    const errorKey = getErrorMessageKey(error);
    return { ok: false, error: t(errorKey as Parameters<typeof t>[0]) };
  }

  revalidatePath('/notifications');
  revalidatePath('/dashboard');
  return { ok: true, data: undefined };
}
