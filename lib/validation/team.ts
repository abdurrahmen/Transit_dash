import { z } from 'zod';
import { ROLES } from '@/lib/domain/roles';

export const inviteMemberSchema = z.object({
  role_keys: z.array(z.enum(ROLES)).min(1, 'validation.roles_required'),
  email: z.string().trim().email('validation.email_invalid').or(z.literal('')).optional(),
  expires_in_days: z.number().int().min(1).max(30).default(7),
});

export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;

export const updateRolesSchema = z.object({
  role_keys: z.array(z.enum(ROLES)).min(1, 'validation.roles_required'),
});

export type UpdateRolesInput = z.infer<typeof updateRolesSchema>;

export const upsertDelegateSchema = z.object({
  membership_id: z.string().uuid(),
  kind: z.enum(['licence_holder', 'delegate']),
  tasks: z.array(z.enum(['sign_declarations', 'present_goods', 'other_formalities'])).min(1, 'validation.tasks_required'),
  customs_reference: z.string().trim().min(2, 'validation.customs_reference_required'),
  declared_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'validation.date_invalid'),
  notes: z.string().trim().optional(),
  customs_notified_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'validation.date_invalid').or(z.literal('')).optional(),
  delegate_id: z.string().uuid().optional(),
});

export type UpsertDelegateInput = z.infer<typeof upsertDelegateSchema>;
