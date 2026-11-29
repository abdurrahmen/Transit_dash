'use server';

import { createClient } from '@/lib/supabase/server';
import { getContext, can } from '@/lib/auth/context';
import {
  businessRulesSchema,
  type BusinessRulesInput,
} from '@/lib/validation/rules';
import { getErrorMessageKey } from '@/lib/errors';
import { revalidatePath } from 'next/cache';
import type { ActionState } from '@/app/(auth)/actions';

export async function updateBusinessRulesAction(
  input: BusinessRulesInput,
): Promise<ActionState<void>> {
  const context = await getContext();
  if (!can(context, 'rules.manage') || !context?.firm?.id) {
    return { ok: false, error: 'errors.unauthorized' };
  }

  const parsed = businessRulesSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || 'errors.generic',
    };
  }

  const firmId = context.firm.id;
  const supabase = await createClient();

  // Update each rule in public.business_rules
  // The database trigger updates updated_by = auth.uid() and updated_at = now()
  // and writes the old and new value to audit_log
  for (const [key, value] of Object.entries(parsed.data)) {
    const { error } = await supabase
      .from('business_rules')
      .update({
        value: JSON.stringify(value),
      })
      .eq('firm_id', firmId)
      .eq('key', key);

    if (error) {
      return { ok: false, error: getErrorMessageKey(error) };
    }
  }

  revalidatePath('/settings/rules');
  return { ok: true, data: undefined };
}
