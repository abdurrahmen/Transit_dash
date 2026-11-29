import { z } from 'zod';

export const productFamilySchema = z.object({
  name: z.string().trim().min(1, 'validation.name_required').max(100),
  description: z.string().trim().max(500).optional().or(z.literal('')),
});

export type ProductFamilyInput = z.infer<typeof productFamilySchema>;

export const documentTypeSchema = z.object({
  name: z.string().trim().min(1, 'validation.name_required').max(100),
  scope: z.enum(['file', 'client']),
});

export type DocumentTypeInput = z.infer<typeof documentTypeSchema>;

export const updateDocumentTypeSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1, 'validation.name_required').max(100),
});

export type UpdateDocumentTypeInput = z.infer<typeof updateDocumentTypeSchema>;

export const setRequirementSchema = z.object({
  product_family_id: z.string().uuid(),
  document_type_id: z.string().uuid(),
  state: z.enum(['not_used', 'optional', 'required']),
});

export type SetRequirementInput = z.infer<typeof setRequirementSchema>;

export const reorderDocumentTypeSchema = z.object({
  id: z.string().uuid(),
  direction: z.enum(['up', 'down']),
});

export type ReorderDocumentTypeInput = z.infer<typeof reorderDocumentTypeSchema>;
