import { z } from 'zod';

export const stageKeys = [
  'pre_domiciliation',
  'shipment',
  'arrival',
  'delivery_order',
  'declaration',
  'inspection',
  'duties',
  'release',
  'delivery_invoicing',
] as const;

export const customsChannels = ['green', 'orange', 'red'] as const;

export const createFileSchema = z.object({
  clientId: z.string().uuid({ message: 'client_required' }),
  productFamilyId: z.string().uuid({ message: 'product_family_required' }),
  goodsDescription: z
    .string()
    .trim()
    .min(1, { message: 'goods_description_required' })
    .max(500, { message: 'goods_description_too_long' }),
  assignedTo: z.string().uuid().optional().nullable().or(z.literal('')),
  stage: z.enum(stageKeys).default('pre_domiciliation'),
  clientReference: z.string().trim().max(100).optional().nullable().or(z.literal('')),
});

export type CreateFileInput = z.infer<typeof createFileSchema>;

export const updateFileShipmentSchema = z.object({
  billOfLadingNo: z.string().trim().max(100).optional().nullable().or(z.literal('')),
  shippingLine: z.string().trim().max(100).optional().nullable().or(z.literal('')),
  vesselName: z.string().trim().max(100).optional().nullable().or(z.literal('')),
  loadingPort: z.string().trim().max(100).optional().nullable().or(z.literal('')),
  dischargePort: z.string().trim().max(100).optional().nullable().or(z.literal('')),
  originCountry: z.string().trim().max(100).optional().nullable().or(z.literal('')),
  incoterm: z.string().trim().max(20).optional().nullable().or(z.literal('')),
  expectedArrivalOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable().or(z.literal('')),
  arrivedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable().or(z.literal('')),
});

export type UpdateFileShipmentInput = z.infer<typeof updateFileShipmentSchema>;

export const updateFileBankSchema = z.object({
  domiciliationRef: z.string().trim().max(100).optional().nullable().or(z.literal('')),
  domiciliationBank: z.string().trim().max(100).optional().nullable().or(z.literal('')),
  invoiceNo: z.string().trim().max(100).optional().nullable().or(z.literal('')),
  invoiceAmount: z.coerce.number().positive().optional().nullable(),
  invoiceCurrency: z.string().trim().length(3).toUpperCase().optional().nullable().or(z.literal('')),
});

export type UpdateFileBankInput = z.infer<typeof updateFileBankSchema>;

export const updateFileCustomsSchema = z.object({
  declarationNotes: z.string().trim().max(2000).optional().nullable().or(z.literal('')),
  inspectionOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable().or(z.literal('')),
  dutiesSettledOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable().or(z.literal('')),
  releasedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable().or(z.literal('')),
  removedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable().or(z.literal('')),
  deliveredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable().or(z.literal('')),
});

export type UpdateFileCustomsInput = z.infer<typeof updateFileCustomsSchema>;

export const containerSchema = z.object({
  containerNo: z
    .string()
    .trim()
    .min(1, { message: 'container_no_required' })
    .max(30),
  containerType: z.string().trim().max(50).optional().nullable().or(z.literal('')),
  sealNo: z.string().trim().max(50).optional().nullable().or(z.literal('')),
  weightKg: z.coerce.number().positive().optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable().or(z.literal('')),
});

export type ContainerInput = z.infer<typeof containerSchema>;

export const fileNoteSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, { message: 'note_body_required' })
    .max(5000, { message: 'note_body_too_long' }),
});

export type FileNoteInput = z.infer<typeof fileNoteSchema>;

export const changeStageSchema = z.object({
  toStage: z.enum(stageKeys, { message: 'invalid_stage' }),
  note: z.string().trim().max(1000).optional().nullable().or(z.literal('')),
});

export type ChangeStageInput = z.infer<typeof changeStageSchema>;

export const deliveryOrderSchema = z.object({
  number: z
    .string()
    .trim()
    .min(1, { message: 'delivery_order_number_required' })
    .max(100),
  receivedOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'date_invalid' }),
});

export type DeliveryOrderInput = z.infer<typeof deliveryOrderSchema>;

export const channelSchema = z.object({
  channel: z.enum(customsChannels, { message: 'channel_required' }),
  inspectionOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'date_invalid' })
    .optional()
    .nullable()
    .or(z.literal('')),
});

export type ChannelInput = z.infer<typeof channelSchema>;

export const cancelFileSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, { message: 'reason_required' })
    .max(1000, { message: 'reason_too_long' }),
});

export type CancelFileInput = z.infer<typeof cancelFileSchema>;

export const assignFilesSchema = z.object({
  fileIds: z.array(z.string().uuid()).min(1).max(50),
  assignee: z.string().uuid().optional().nullable().or(z.literal('')),
});

export type AssignFilesInput = z.infer<typeof assignFilesSchema>;

export const lodgeDeclarationSchema = z.object({
  declarationNo: z
    .string()
    .trim()
    .min(3, { message: 'declaration_no_min' })
    .max(30, { message: 'declaration_no_max' }),
  lodgedOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'date_invalid' }),
});

export type LodgeDeclarationInput = z.infer<typeof lodgeDeclarationSchema>;

export const confirmIncompleteSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, { message: 'reason_min_10' })
    .max(1000, { message: 'reason_too_long' }),
});

export type ConfirmIncompleteInput = z.infer<typeof confirmIncompleteSchema>;

export const declarationNotesSchema = z.object({
  notes: z.string().trim().max(2000).optional().nullable().or(z.literal('')),
});

export type DeclarationNotesInput = z.infer<typeof declarationNotesSchema>;

export const deboursSchema = z.object({
  category: z.string().min(1),
  description: z.string().trim().min(1).max(255),
  amountDzd: z.coerce.number().min(0),
  receiptNo: z.string().trim().max(100).optional().nullable().or(z.literal('')),
  paidBy: z.enum(['agency', 'client']).default('agency'),
  paidOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable().or(z.literal('')),
  status: z.enum(['pending', 'paid', 'reimbursed']).default('paid'),
  notes: z.string().trim().max(500).optional().nullable().or(z.literal('')),
});

export type DeboursInput = z.infer<typeof deboursSchema>;

