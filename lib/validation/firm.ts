import { z } from 'zod';

export const createFirmSchema = z.object({
  name: z.string().trim().min(2, 'validation.firm_name_required'),
  phone: z.string().trim().optional(),
  city: z.string().trim().optional(),
});

export type CreateFirmInput = z.infer<typeof createFirmSchema>;

export const updateFirmSchema = z.object({
  name: z.string().trim().min(2, 'validation.firm_name_required'),
  address: z.string().trim().optional(),
  city: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  email: z.string().trim().email('validation.email_invalid').or(z.literal('')).optional(),
  licence_reference: z.string().trim().optional(),
});

export type UpdateFirmInput = z.infer<typeof updateFirmSchema>;
