'use server';

import { revalidatePath } from 'next/cache';
import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getContext, can } from '@/lib/auth/context';
import { getErrorMessageKey, type ActionResult } from '@/lib/errors';
import {
  authorisationFormSchema,
  AuthorisationFormInput,
} from '@/lib/validation/authorisations';
import { todayDz } from '@/lib/format';

export async function createAuthorisationAction(
  input: AuthorisationFormInput,
): Promise<ActionResult<{ id: string }>> {
  const t = await getTranslations();
  const context = await getContext();

  if (!context || !can(context, 'authorisations.write') || !context.firm?.id) {
    return { ok: false, error: t('errors.unauthorized') };
  }

  const parsed = authorisationFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('authorisations')
    .insert({
      firm_id: context.firm.id,
      client_id: parsed.data.clientId,
      file_id: parsed.data.fileId || null,
      kind: parsed.data.kind,
      issuing_body: parsed.data.issuingBody || null,
      reference: parsed.data.reference || null,
      status: parsed.data.status,
      requested_on: parsed.data.requestedOn || null,
      obtained_on: parsed.data.obtainedOn || null,
      expires_on: parsed.data.expiresOn || null,
      single_window_entered_on: parsed.data.singleWindowEnteredOn || null,
      document_id: parsed.data.documentId || null,
      notes: parsed.data.notes || null,
    })
    .select('id')
    .single();

  if (error) {
    return { ok: false, error: t(getErrorMessageKey(error)) };
  }

  revalidatePath('/authorisations');
  if (parsed.data.fileId) {
    revalidatePath(`/files/${parsed.data.fileId}`);
  }
  revalidatePath(`/clients/${parsed.data.clientId}`);

  return { ok: true, data: { id: data.id } };
}

export async function updateAuthorisationAction(
  id: string,
  input: AuthorisationFormInput,
  contextPath?: string,
): Promise<ActionResult> {
  const t = await getTranslations();
  const context = await getContext();

  if (!context || !can(context, 'authorisations.write') || !context.firm?.id) {
    return { ok: false, error: t('errors.unauthorized') };
  }

  const parsed = authorisationFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: t('errors.validation') };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('authorisations')
    .update({
      client_id: parsed.data.clientId,
      file_id: parsed.data.fileId || null,
      kind: parsed.data.kind,
      issuing_body: parsed.data.issuingBody || null,
      reference: parsed.data.reference || null,
      status: parsed.data.status,
      requested_on: parsed.data.requestedOn || null,
      obtained_on: parsed.data.obtainedOn || null,
      expires_on: parsed.data.expiresOn || null,
      single_window_entered_on: parsed.data.singleWindowEnteredOn || null,
      document_id: parsed.data.documentId || null,
      notes: parsed.data.notes || null,
    })
    .eq('id', id)
    .eq('firm_id', context.firm.id);

  if (error) {
    return { ok: false, error: t(getErrorMessageKey(error)) };
  }

  revalidatePath('/authorisations');
  if (parsed.data.fileId) {
    revalidatePath(`/files/${parsed.data.fileId}`);
  }
  revalidatePath(`/clients/${parsed.data.clientId}`);
  if (contextPath) {
    revalidatePath(contextPath);
  }

  return { ok: true, data: undefined };
}

export async function deleteAuthorisationAction(
  id: string,
  contextPath?: string,
): Promise<ActionResult> {
  const t = await getTranslations();
  const context = await getContext();

  if (!context || !can(context, 'authorisations.write') || !context.firm?.id) {
    return { ok: false, error: t('errors.unauthorized') };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('authorisations')
    .delete()
    .eq('id', id)
    .eq('firm_id', context.firm.id);

  if (error) {
    return { ok: false, error: t(getErrorMessageKey(error)) };
  }

  revalidatePath('/authorisations');
  if (contextPath) {
    revalidatePath(contextPath);
  }

  return { ok: true, data: undefined };
}

export async function markAuthorisationRequestedAction(
  id: string,
  contextPath?: string,
): Promise<ActionResult> {
  const t = await getTranslations();
  const context = await getContext();

  if (!context || !can(context, 'authorisations.write') || !context.firm?.id) {
    return { ok: false, error: t('errors.unauthorized') };
  }

  const today = todayDz();

  const supabase = await createClient();
  const { error } = await supabase
    .from('authorisations')
    .update({
      status: 'requested',
      requested_on: today,
    })
    .eq('id', id)
    .eq('firm_id', context.firm.id);

  if (error) {
    return { ok: false, error: t(getErrorMessageKey(error)) };
  }

  revalidatePath('/authorisations');
  if (contextPath) {
    revalidatePath(contextPath);
  }

  return { ok: true, data: undefined };
}

export async function markAuthorisationSingleWindowAction(
  id: string,
  contextPath?: string,
): Promise<ActionResult> {
  const t = await getTranslations();
  const context = await getContext();

  if (!context || !can(context, 'authorisations.write') || !context.firm?.id) {
    return { ok: false, error: t('errors.unauthorized') };
  }

  const today = todayDz();

  const supabase = await createClient();
  const { error } = await supabase
    .from('authorisations')
    .update({
      single_window_entered_on: today,
    })
    .eq('id', id)
    .eq('firm_id', context.firm.id);

  if (error) {
    return { ok: false, error: t(getErrorMessageKey(error)) };
  }

  revalidatePath('/authorisations');
  if (contextPath) {
    revalidatePath(contextPath);
  }

  return { ok: true, data: undefined };
}
