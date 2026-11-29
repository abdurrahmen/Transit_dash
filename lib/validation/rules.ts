import { z } from 'zod';

export const businessRulesSchema = z.object({
  declaration_window_days: z
    .number()
    .int()
    .min(1, 'validation.days_range_1_365')
    .max(365, 'validation.days_range_1_365'),
  temporary_storage_days: z
    .number()
    .int()
    .min(1, 'validation.days_range_1_365')
    .max(365, 'validation.days_range_1_365'),
  removal_after_release_days: z
    .number()
    .int()
    .min(1, 'validation.days_range_1_365')
    .max(365, 'validation.days_range_1_365'),
  deadline_warning_days: z
    .number()
    .int()
    .min(0, 'validation.days_range_0_30')
    .max(30, 'validation.days_range_0_30'),
  authorisation_warning_days: z
    .number()
    .int()
    .min(0, 'validation.days_range_0_90')
    .max(90, 'validation.days_range_0_90'),
  delegate_notice_days: z
    .number()
    .int()
    .min(1, 'validation.days_range_1_60')
    .max(60, 'validation.days_range_1_60'),
  bad_required_before_declaration: z.boolean(),
  bad_required_from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'validation.date_invalid'),
  undeclared_may_prepare: z.boolean(),
  file_number_prefix: z
    .string()
    .trim()
    .regex(/^[A-Z]{2,5}$/, 'validation.prefix_format'),
});

export type BusinessRulesInput = z.infer<typeof businessRulesSchema>;
