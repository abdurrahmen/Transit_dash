'use server';

import { createClient } from '@/lib/supabase/server';
import { loginSchema, registerSchema, forgotPasswordSchema, resetPasswordSchema } from '@/lib/validation/auth';
import { safeNextPath } from '@/lib/validation/url';
import { resolveLocale } from '@/lib/i18n/locale';
import { getErrorMessageKey } from '@/lib/errors';
import { redirect } from 'next/navigation';

export type ActionState<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function signInAction(formData: FormData): Promise<ActionState<{ nextUrl: string }>> {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const next = formData.get('next') as string | null;

  const parsed = loginSchema.safeParse({ email, password });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'validation.email_invalid' };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  const destination = safeNextPath(next);
  return { ok: true, data: { nextUrl: destination } };
}

export async function signUpAction(formData: FormData): Promise<ActionState<{ email: string }>> {
  const full_name = formData.get('full_name') as string;
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const phone = formData.get('phone') as string;
  const locale = resolveLocale(formData.get('locale'));

  const parsed = registerSchema.safeParse({ full_name, email, password, phone, locale });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'validation.name_required' };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.full_name,
        phone: parsed.data.phone || null,
        locale: parsed.data.locale,
      },
    },
  });

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  return { ok: true, data: { email: parsed.data.email } };
}

export async function forgotPasswordAction(formData: FormData): Promise<ActionState<void>> {
  const email = formData.get('email') as string;
  const parsed = forgotPasswordSchema.safeParse({ email });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'validation.email_invalid' };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email);

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  return { ok: true, data: undefined };
}

export async function resetPasswordAction(formData: FormData): Promise<ActionState<void>> {
  const password = formData.get('password') as string;
  const confirm_password = formData.get('confirm_password') as string;

  const parsed = resetPasswordSchema.safeParse({ password, confirm_password });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'validation.passwords_must_match' };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  return { ok: true, data: undefined };
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}

export async function acceptInviteAction(token: string): Promise<ActionState<{ membershipId: string }>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('accept_invitation', { p_token: token });

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  return { ok: true, data: { membershipId: data as string } };
}
