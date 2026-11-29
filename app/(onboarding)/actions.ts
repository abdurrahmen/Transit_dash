'use server';

import { createClient } from '@/lib/supabase/server';
import { createFirmSchema } from '@/lib/validation/firm';
import { getErrorMessageKey } from '@/lib/errors';
import type { ActionState } from '@/app/(auth)/actions';

export async function createFirmAction(formData: FormData): Promise<ActionState<{ firmId: string }>> {
  const name = formData.get('name') as string;
  const phone = formData.get('phone') as string;
  const city = formData.get('city') as string;

  const parsed = createFirmSchema.safeParse({ name, phone, city });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'validation.firm_name_required' };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('create_firm', {
    p_name: parsed.data.name,
    p_phone: parsed.data.phone || null,
    p_city: parsed.data.city || null,
  });

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  return { ok: true, data: { firmId: data as string } };
}
