'use server';

import { createClient } from '@/lib/supabase/server';
import { inviteMemberSchema, updateRolesSchema, upsertDelegateSchema } from '@/lib/validation/team';
import { getErrorMessageKey } from '@/lib/errors';
import type { ActionState } from '@/app/(auth)/actions';
import { revalidatePath } from 'next/cache';

export async function createInviteAction(formData: FormData): Promise<ActionState<{ id: string; token: string }>> {
  const role_keys = formData.getAll('role_keys') as string[];
  const email = formData.get('email') as string;
  const expires_in_days = parseInt(formData.get('expires_in_days') as string, 10) || 7;

  const parsed = inviteMemberSchema.safeParse({ role_keys, email, expires_in_days });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'validation.roles_required' };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('create_invitation', {
    p_role_keys: parsed.data.role_keys,
    p_email: parsed.data.email || null,
    p_expires_in_days: parsed.data.expires_in_days,
  });

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/team');
  return { ok: true, data: data as unknown as { id: string; token: string } };
}

export async function revokeInviteAction(invitationId: string): Promise<ActionState<void>> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('revoke_invitation', { p_invitation_id: invitationId });

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/team');
  return { ok: true, data: undefined };
}

export async function setMemberRolesAction(
  membershipId: string,
  roleKeys: string[]
): Promise<ActionState<void>> {
  const parsed = updateRolesSchema.safeParse({ role_keys: roleKeys });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'validation.roles_required' };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc('set_member_roles', {
    p_membership_id: membershipId,
    p_role_keys: parsed.data.role_keys,
  });

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/team');
  revalidatePath(`/team/${membershipId}`);
  return { ok: true, data: undefined };
}

export async function deactivateMemberAction(membershipId: string): Promise<ActionState<void>> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('deactivate_member', { p_membership_id: membershipId });

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/team');
  revalidatePath(`/team/${membershipId}`);
  return { ok: true, data: undefined };
}

export async function reactivateMemberAction(membershipId: string): Promise<ActionState<void>> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('reactivate_member', { p_membership_id: membershipId });

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/team');
  revalidatePath(`/team/${membershipId}`);
  return { ok: true, data: undefined };
}

export async function upsertDelegateAction(formData: FormData): Promise<ActionState<{ id: string }>> {
  const membership_id = formData.get('membership_id') as string;
  const kind = formData.get('kind') as 'licence_holder' | 'delegate';
  const tasks = formData.getAll('tasks') as ('sign_declarations' | 'present_goods' | 'other_formalities')[];
  const customs_reference = formData.get('customs_reference') as string;
  const declared_on = formData.get('declared_on') as string;
  const notes = formData.get('notes') as string;
  const customs_notified_on = formData.get('customs_notified_on') as string;
  const delegate_id = formData.get('delegate_id') as string | null;

  const parsed = upsertDelegateSchema.safeParse({
    membership_id,
    kind,
    tasks,
    customs_reference,
    declared_on,
    notes,
    customs_notified_on: customs_notified_on || undefined,
    delegate_id: delegate_id || undefined,
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'validation.customs_reference_required' };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('upsert_delegate', {
    p_membership_id: parsed.data.membership_id,
    p_kind: parsed.data.kind,
    p_tasks: parsed.data.tasks,
    p_customs_reference: parsed.data.customs_reference,
    p_declared_on: parsed.data.declared_on,
    p_notes: parsed.data.notes || null,
    p_customs_notified_on: parsed.data.customs_notified_on || null,
    p_delegate_id: parsed.data.delegate_id || null,
  });

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/team');
  return { ok: true, data: { id: data as string } };
}

export async function cancelDelegateAction(
  delegateId: string,
  cancelledOn?: string
): Promise<ActionState<void>> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('cancel_delegate', {
    p_delegate_id: delegateId,
    p_cancelled_on: cancelledOn || null,
  });

  if (error) {
    return { ok: false, error: getErrorMessageKey(error) };
  }

  revalidatePath('/team');
  return { ok: true, data: undefined };
}
