import { z } from 'zod';

export const LEGAL_FORMS = [
  'SARL',
  'EURL',
  'SPA',
  'SNC',
  'sole_proprietorship',
  'other',
] as const;

export type LegalForm = (typeof LEGAL_FORMS)[number];

const digitsOnly = z
  .string()
  .trim()
  .regex(/^\d*$/, 'validation.digits_only')
  .optional()
  .or(z.literal(''));

export const createClientSchema = z.object({
  name: z.string().trim().min(1, 'validation.client_name_required').max(200),
  legal_form: z.enum(LEGAL_FORMS).optional().or(z.literal('')),
  trade_register_no: z.string().trim().max(100).optional().or(z.literal('')),
  nif: digitsOnly,
  nis: digitsOnly,
  tax_article: z.string().trim().max(100).optional().or(z.literal('')),
  address: z.string().trim().max(500).optional().or(z.literal('')),
  city: z.string().trim().max(100).optional().or(z.literal('')),
  wilaya: z.string().trim().max(100).optional().or(z.literal('')),
  phone: z.string().trim().max(50).optional().or(z.literal('')),
  email: z.string().trim().email('validation.email_invalid').optional().or(z.literal('')),
  bank_name: z.string().trim().max(100).optional().or(z.literal('')),
  notes: z.string().trim().max(2000).optional().or(z.literal('')),
});

export type CreateClientInput = z.infer<typeof createClientSchema>;

export const updateClientSchema = createClientSchema.extend({
  id: z.string().uuid(),
  updated_at: z.string().min(1),
});

export type UpdateClientInput = z.infer<typeof updateClientSchema>;

export const clientContactSchema = z.object({
  id: z.string().uuid().optional(),
  client_id: z.string().uuid(),
  full_name: z.string().trim().min(1, 'validation.contact_name_required').max(200),
  job_title: z.string().trim().max(100).optional().or(z.literal('')),
  phone: z.string().trim().max(50).optional().or(z.literal('')),
  email: z.string().trim().email('validation.email_invalid').optional().or(z.literal('')),
  is_primary: z.boolean().default(false),
  notes: z.string().trim().max(1000).optional().or(z.literal('')),
});

export type ClientContactInput = z.infer<typeof clientContactSchema>;
