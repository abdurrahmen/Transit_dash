'use server';

import { createClient } from '@/lib/supabase/server';
import { getContext, can } from '@/lib/auth/context';
import { updateProfileSchema, changePasswordSchema } from '@/lib/validation/auth';
import { updateFirmSchema } from '@/lib/validation/firm';
import { getErrorMessageKey } from '@/lib/errors';
import type { ActionState } from '@/app/(auth)/actions';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';

export async function updateProfileAction(formData: FormData): Promise<ActionState<void>> {
  const full_name = formData.get('full_name') as string;
  const phone = formData.get('phone') as string;
  const locale = formData.get('locale') as string;

  const parsed = updateProfileSchema.safeParse({ full_name, phone, locale });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'validation.name_required' };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: 'errors.unauthorized' };
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: parsed.data.full_name,
      phone: parsed.data.phone || null,
      locale: parsed.data.locale,
    })
    .eq('id', user.id);

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  // Update locale cookie
  const cookieStore = await cookies();
  cookieStore.set('locale', parsed.data.locale, {
    path: '/',
    maxAge: 31536000,
    sameSite: 'lax',
  });

  revalidatePath('/settings/profile');
  revalidatePath('/', 'layout');
  return { ok: true, data: undefined };
}

export async function changePasswordAction(formData: FormData): Promise<ActionState<void>> {
  const password = formData.get('password') as string;
  const confirm_password = formData.get('confirm_password') as string;

  const parsed = changePasswordSchema.safeParse({ password, confirm_password });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'validation.passwords_must_match' };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  return { ok: true, data: undefined };
}

export async function updateFirmAction(formData: FormData): Promise<ActionState<void>> {
  const context = await getContext();
  if (!can(context, 'firm.manage') || !context?.firm?.id) {
    return { ok: false, error: 'errors.unauthorized' };
  }

  const firmId = context.firm.id;
  const name = formData.get('name') as string;
  const address = formData.get('address') as string;
  const city = formData.get('city') as string;
  const phone = formData.get('phone') as string;
  const email = formData.get('email') as string;
  const licence_reference = formData.get('licence_reference') as string;
  const expected_updated_at = formData.get('expected_updated_at') as string;

  const parsed = updateFirmSchema.safeParse({
    name,
    address,
    city,
    phone,
    email,
    licence_reference,
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'validation.firm_name_required' };
  }

  const supabase = await createClient();

  // Optimistic locking / updated_at conflict check
  if (expected_updated_at) {
    const { data: current, error: fetchError } = await supabase
      .from('firms')
      .select('updated_at')
      .eq('id', firmId)
      .single();

    if (fetchError || !current) {
      return { ok: false, error: 'errors.rpc.not_found' };
    }

    if (current.updated_at !== expected_updated_at) {
      return { ok: false, error: 'settings.firm.conflict' };
    }
  }

  const { error } = await supabase
    .from('firms')
    .update({
      name: parsed.data.name,
      address: parsed.data.address || null,
      city: parsed.data.city || null,
      phone: parsed.data.phone || null,
      email: parsed.data.email || null,
      licence_reference: parsed.data.licence_reference || null,
    })
    .eq('id', firmId);

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/settings/firm');
  revalidatePath('/', 'layout');
  return { ok: true, data: undefined };
}
