'use server';

import { createClient } from '@/lib/supabase/server';
import { getContext, can } from '@/lib/auth/context';
import {
  createClientSchema,
  updateClientSchema,
  clientContactSchema,
  type CreateClientInput,
  type UpdateClientInput,
  type ClientContactInput,
} from '@/lib/validation/client';
import { getErrorMessageKey } from '@/lib/errors';
import { revalidatePath } from 'next/cache';

export type ClientActionState<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string; duplicateClientId?: string };

export async function createClientAction(
  input: CreateClientInput,
): Promise<ClientActionState<{ id: string }>> {
  const context = await getContext();
  if (!can(context, 'clients.write') || !context?.firm?.id) {
    return { ok: false, error: 'errors.unauthorized' };
  }

  const parsed = createClientSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || 'validation.client_name_required',
    };
  }

  const firmId = context.firm.id;
  const supabase = await createClient();

  // Check unique NIF per firm for unarchived clients
  if (parsed.data.nif) {
    const { data: existing } = await supabase
      .from('clients')
      .select('id')
      .eq('firm_id', firmId)
      .eq('nif', parsed.data.nif)
      .is('archived_at', null)
      .maybeSingle();

    if (existing) {
      return {
        ok: false,
        error: 'clients.form.duplicateNifError',
        duplicateClientId: existing.id,
      };
    }
  }

  const { data: inserted, error } = await supabase
    .from('clients')
    .insert({
      firm_id: firmId,
      name: parsed.data.name,
      legal_form: parsed.data.legal_form || null,
      trade_register_no: parsed.data.trade_register_no || null,
      nif: parsed.data.nif || null,
      nis: parsed.data.nis || null,
      tax_article: parsed.data.tax_article || null,
      address: parsed.data.address || null,
      city: parsed.data.city || null,
      wilaya: parsed.data.wilaya || null,
      phone: parsed.data.phone || null,
      email: parsed.data.email || null,
      bank_name: parsed.data.bank_name || null,
      notes: parsed.data.notes || null,
    })
    .select('id')
    .single();

  if (error || !inserted) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/clients');
  return { ok: true, data: { id: inserted.id } };
}

export async function updateClientAction(
  input: UpdateClientInput,
): Promise<ClientActionState<void>> {
  const context = await getContext();
  if (!can(context, 'clients.write') || !context?.firm?.id) {
    return { ok: false, error: 'errors.unauthorized' };
  }

  const parsed = updateClientSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || 'validation.client_name_required',
    };
  }

  const firmId = context.firm.id;
  const supabase = await createClient();

  // Optimistic locking / conflict check
  const { data: current, error: fetchError } = await supabase
    .from('clients')
    .select('id, nif, updated_at')
    .eq('id', parsed.data.id)
    .eq('firm_id', firmId)
    .maybeSingle();

  if (fetchError || !current) {
    return { ok: false, error: 'errors.rpc.not_found' };
  }

  if (current.updated_at !== parsed.data.updated_at) {
    return { ok: false, error: 'clients.form.conflictError' };
  }

  // Check NIF uniqueness if changed
  if (parsed.data.nif && parsed.data.nif !== current.nif) {
    const { data: existing } = await supabase
      .from('clients')
      .select('id')
      .eq('firm_id', firmId)
      .eq('nif', parsed.data.nif)
      .neq('id', parsed.data.id)
      .is('archived_at', null)
      .maybeSingle();

    if (existing) {
      return {
        ok: false,
        error: 'clients.form.duplicateNifError',
        duplicateClientId: existing.id,
      };
    }
  }

  const { error } = await supabase
    .from('clients')
    .update({
      name: parsed.data.name,
      legal_form: parsed.data.legal_form || null,
      trade_register_no: parsed.data.trade_register_no || null,
      nif: parsed.data.nif || null,
      nis: parsed.data.nis || null,
      tax_article: parsed.data.tax_article || null,
      address: parsed.data.address || null,
      city: parsed.data.city || null,
      wilaya: parsed.data.wilaya || null,
      phone: parsed.data.phone || null,
      email: parsed.data.email || null,
      bank_name: parsed.data.bank_name || null,
      notes: parsed.data.notes || null,
    })
    .eq('id', parsed.data.id)
    .eq('firm_id', firmId);

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/clients');
  revalidatePath(`/clients/${parsed.data.id}`);
  return { ok: true, data: undefined };
}

export async function archiveClientAction(
  clientId: string,
): Promise<ClientActionState<void>> {
  const context = await getContext();
  if (!can(context, 'clients.archive') || !context?.firm?.id) {
    return { ok: false, error: 'errors.unauthorized' };
  }

  const firmId = context.firm.id;
  const supabase = await createClient();

  const { error } = await supabase
    .from('clients')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', clientId)
    .eq('firm_id', firmId);

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/clients');
  revalidatePath(`/clients/${clientId}`);
  return { ok: true, data: undefined };
}

export async function restoreClientAction(
  clientId: string,
): Promise<ClientActionState<void>> {
  const context = await getContext();
  if (!can(context, 'clients.archive') || !context?.firm?.id) {
    return { ok: false, error: 'errors.unauthorized' };
  }

  const firmId = context.firm.id;
  const supabase = await createClient();

  // Check if unarchiving would cause duplicate NIF
  const { data: toRestore } = await supabase
    .from('clients')
    .select('nif')
    .eq('id', clientId)
    .eq('firm_id', firmId)
    .single();

  if (toRestore?.nif) {
    const { data: duplicate } = await supabase
      .from('clients')
      .select('id')
      .eq('firm_id', firmId)
      .eq('nif', toRestore.nif)
      .neq('id', clientId)
      .is('archived_at', null)
      .maybeSingle();

    if (duplicate) {
      return {
        ok: false,
        error: 'clients.form.duplicateNifError',
        duplicateClientId: duplicate.id,
      };
    }
  }

  const { error } = await supabase
    .from('clients')
    .update({ archived_at: null })
    .eq('id', clientId)
    .eq('firm_id', firmId);

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/clients');
  revalidatePath(`/clients/${clientId}`);
  return { ok: true, data: undefined };
}

export async function upsertContactAction(
  input: ClientContactInput,
): Promise<ClientActionState<void>> {
  const context = await getContext();
  if (!can(context, 'clients.write') || !context?.firm?.id) {
    return { ok: false, error: 'errors.unauthorized' };
  }

  const parsed = clientContactSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || 'validation.contact_name_required',
    };
  }

  const firmId = context.firm.id;
  const supabase = await createClient();

  // If this contact is marked primary, demote other contacts
  if (parsed.data.is_primary) {
    await supabase
      .from('client_contacts')
      .update({ is_primary: false })
      .eq('client_id', parsed.data.client_id)
      .eq('firm_id', firmId);
  }

  if (parsed.data.id) {
    const { error } = await supabase
      .from('client_contacts')
      .update({
        full_name: parsed.data.full_name,
        job_title: parsed.data.job_title || null,
        phone: parsed.data.phone || null,
        email: parsed.data.email || null,
        is_primary: parsed.data.is_primary,
        notes: parsed.data.notes || null,
      })
      .eq('id', parsed.data.id)
      .eq('client_id', parsed.data.client_id)
      .eq('firm_id', firmId);

    if (error) {
      return { ok: false, error: getErrorMessageKey(error) };
    }
  } else {
    const { error } = await supabase.from('client_contacts').insert({
      firm_id: firmId,
      client_id: parsed.data.client_id,
      full_name: parsed.data.full_name,
      job_title: parsed.data.job_title || null,
      phone: parsed.data.phone || null,
      email: parsed.data.email || null,
      is_primary: parsed.data.is_primary,
      notes: parsed.data.notes || null,
    });

    if (error) {
      return { ok: false, error: getErrorMessageKey(error) };
    }
  }

  revalidatePath(`/clients/${parsed.data.client_id}`);
  return { ok: true, data: undefined };
}

export async function deleteContactAction(
  contactId: string,
  clientId: string,
): Promise<ClientActionState<void>> {
  const context = await getContext();
  if (!can(context, 'clients.write') || !context?.firm?.id) {
    return { ok: false, error: 'errors.unauthorized' };
  }

  const firmId = context.firm.id;
  const supabase = await createClient();

  const { error } = await supabase
    .from('client_contacts')
    .delete()
    .eq('id', contactId)
    .eq('client_id', clientId)
    .eq('firm_id', firmId);

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath(`/clients/${clientId}`);
  return { ok: true, data: undefined };
}
