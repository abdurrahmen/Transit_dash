'use server';

import { createClient } from '@/lib/supabase/server';
import { getContext, can } from '@/lib/auth/context';
import {
  productFamilySchema,
  documentTypeSchema,
  updateDocumentTypeSchema,
  setRequirementSchema,
  type ProductFamilyInput,
  type DocumentTypeInput,
  type UpdateDocumentTypeInput,
  type SetRequirementInput,
} from '@/lib/validation/checklists';
import { getErrorMessageKey } from '@/lib/errors';
import { revalidatePath } from 'next/cache';
import type { ActionState } from '@/app/(auth)/actions';

export async function createProductFamilyAction(
  input: ProductFamilyInput,
): Promise<ActionState<{ id: string }>> {
  const context = await getContext();
  if (!can(context, 'checklists.manage') || !context?.firm?.id) {
    return { ok: false, error: 'errors.unauthorized' };
  }

  const parsed = productFamilySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || 'validation.name_required',
    };
  }

  const firmId = context.firm.id;
  const supabase = await createClient();

  const { data: inserted, error } = await supabase
    .from('product_families')
    .insert({
      firm_id: firmId,
      name: parsed.data.name,
      description: parsed.data.description || null,
    })
    .select('id')
    .single();

  if (error || !inserted) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/settings/checklists');
  return { ok: true, data: { id: inserted.id } };
}

export async function updateProductFamilyAction(
  id: string,
  input: ProductFamilyInput,
): Promise<ActionState<void>> {
  const context = await getContext();
  if (!can(context, 'checklists.manage') || !context?.firm?.id) {
    return { ok: false, error: 'errors.unauthorized' };
  }

  const parsed = productFamilySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || 'validation.name_required',
    };
  }

  const firmId = context.firm.id;
  const supabase = await createClient();

  const { error } = await supabase
    .from('product_families')
    .update({
      name: parsed.data.name,
      description: parsed.data.description || null,
    })
    .eq('id', id)
    .eq('firm_id', firmId);

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/settings/checklists');
  return { ok: true, data: undefined };
}

export async function archiveProductFamilyAction(
  id: string,
): Promise<ActionState<void>> {
  const context = await getContext();
  if (!can(context, 'checklists.manage') || !context?.firm?.id) {
    return { ok: false, error: 'errors.unauthorized' };
  }

  const firmId = context.firm.id;
  const supabase = await createClient();

  const { error } = await supabase
    .from('product_families')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', id)
    .eq('firm_id', firmId);

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/settings/checklists');
  return { ok: true, data: undefined };
}

export async function restoreProductFamilyAction(
  id: string,
): Promise<ActionState<void>> {
  const context = await getContext();
  if (!can(context, 'checklists.manage') || !context?.firm?.id) {
    return { ok: false, error: 'errors.unauthorized' };
  }

  const firmId = context.firm.id;
  const supabase = await createClient();

  const { error } = await supabase
    .from('product_families')
    .update({ archived_at: null })
    .eq('id', id)
    .eq('firm_id', firmId);

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/settings/checklists');
  return { ok: true, data: undefined };
}

export async function setRequirementAction(
  input: SetRequirementInput,
): Promise<ActionState<void>> {
  const context = await getContext();
  if (!can(context, 'checklists.manage') || !context?.firm?.id) {
    return { ok: false, error: 'errors.unauthorized' };
  }

  const parsed = setRequirementSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: 'errors.generic' };
  }

  const supabase = await createClient();
  const { product_family_id, document_type_id, state } = parsed.data;

  if (state === 'not_used') {
    const { error } = await supabase
      .from('product_family_documents')
      .delete()
      .eq('product_family_id', product_family_id)
      .eq('document_type_id', document_type_id);

    if (error) {
      return { ok: false, error: getErrorMessageKey(error) };
    }
  } else {
    const required = state === 'required';
    const { error } = await supabase
      .from('product_family_documents')
      .upsert({
        product_family_id,
        document_type_id,
        required,
      });

    if (error) {
      return { ok: false, error: getErrorMessageKey(error) };
    }
  }

  revalidatePath('/settings/checklists');
  return { ok: true, data: undefined };
}

export async function createDocumentTypeAction(
  input: DocumentTypeInput,
): Promise<ActionState<{ id: string }>> {
  const context = await getContext();
  if (!can(context, 'checklists.manage') || !context?.firm?.id) {
    return { ok: false, error: 'errors.unauthorized' };
  }

  const parsed = documentTypeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || 'validation.name_required',
    };
  }

  const firmId = context.firm.id;
  const supabase = await createClient();

  // Find max sort
  const { data: maxRow } = await supabase
    .from('document_types')
    .select('sort')
    .eq('firm_id', firmId)
    .order('sort', { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextSort = (maxRow?.sort ?? 0) + 1;

  const { data: inserted, error } = await supabase
    .from('document_types')
    .insert({
      firm_id: firmId,
      name: parsed.data.name,
      scope: parsed.data.scope,
      sort: nextSort,
    })
    .select('id')
    .single();

  if (error || !inserted) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/settings/checklists');
  return { ok: true, data: { id: inserted.id } };
}

export async function updateDocumentTypeAction(
  input: UpdateDocumentTypeInput,
): Promise<ActionState<void>> {
  const context = await getContext();
  if (!can(context, 'checklists.manage') || !context?.firm?.id) {
    return { ok: false, error: 'errors.unauthorized' };
  }

  const parsed = updateDocumentTypeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || 'validation.name_required',
    };
  }

  const firmId = context.firm.id;
  const supabase = await createClient();

  const { error } = await supabase
    .from('document_types')
    .update({ name: parsed.data.name })
    .eq('id', parsed.data.id)
    .eq('firm_id', firmId);

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/settings/checklists');
  return { ok: true, data: undefined };
}

export async function archiveDocumentTypeAction(
  id: string,
): Promise<ActionState<void>> {
  const context = await getContext();
  if (!can(context, 'checklists.manage') || !context?.firm?.id) {
    return { ok: false, error: 'errors.unauthorized' };
  }

  const firmId = context.firm.id;
  const supabase = await createClient();

  const { error } = await supabase
    .from('document_types')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', id)
    .eq('firm_id', firmId);

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/settings/checklists');
  return { ok: true, data: undefined };
}

export async function restoreDocumentTypeAction(
  id: string,
): Promise<ActionState<void>> {
  const context = await getContext();
  if (!can(context, 'checklists.manage') || !context?.firm?.id) {
    return { ok: false, error: 'errors.unauthorized' };
  }

  const firmId = context.firm.id;
  const supabase = await createClient();

  const { error } = await supabase
    .from('document_types')
    .update({ archived_at: null })
    .eq('id', id)
    .eq('firm_id', firmId);

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/settings/checklists');
  return { ok: true, data: undefined };
}

export async function reorderDocumentTypeAction(
  id: string,
  direction: 'up' | 'down',
): Promise<ActionState<void>> {
  const context = await getContext();
  if (!can(context, 'checklists.manage') || !context?.firm?.id) {
    return { ok: false, error: 'errors.unauthorized' };
  }

  const firmId = context.firm.id;
  const supabase = await createClient();

  const { data: docTypes, error } = await supabase
    .from('document_types')
    .select('id, sort')
    .eq('firm_id', firmId)
    .order('sort', { ascending: true })
    .order('created_at', { ascending: true });

  if (error || !docTypes) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  const currentIndex = docTypes.findIndex((d) => d.id === id);
  if (currentIndex === -1) {
    return { ok: false, error: 'errors.rpc.not_found' };
  }

  const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
  if (targetIndex < 0 || targetIndex >= docTypes.length) {
    return { ok: true, data: undefined };
  }

  const current = docTypes[currentIndex];
  const target = docTypes[targetIndex];

  let currentSort = current.sort;
  let targetSort = target.sort;
  if (currentSort === targetSort) {
    currentSort = currentIndex;
    targetSort = targetIndex;
  }

  await supabase
    .from('document_types')
    .update({ sort: targetSort })
    .eq('id', current.id)
    .eq('firm_id', firmId);

  await supabase
    .from('document_types')
    .update({ sort: currentSort })
    .eq('id', target.id)
    .eq('firm_id', firmId);

  revalidatePath('/settings/checklists');
  return { ok: true, data: undefined };
}
