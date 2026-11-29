import { z } from 'zod';

export const authorisationStatusEnum = z.enum([
  'to_request',
  'requested',
  'obtained',
  'refused',
]);

export type AuthorisationStatus = z.infer<typeof authorisationStatusEnum>;

/**
 * Base schema for creating or updating an authorisation
 */
export const authorisationFormSchema = z
  .object({
    clientId: z.string().uuid({ message: 'validation.clientRequired' }),
    fileId: z.string().uuid().nullable().optional(),
    kind: z.string().trim().min(1, { message: 'validation.kindRequired' }).max(150),
    issuingBody: z.string().trim().max(200).nullable().optional(),
    reference: z.string().trim().max(100).nullable().optional(),
    status: authorisationStatusEnum.default('to_request'),
    requestedOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'validation.invalidDate' })
      .nullable()
      .optional(),
    obtainedOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'validation.invalidDate' })
      .nullable()
      .optional(),
    expiresOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'validation.invalidDate' })
      .nullable()
      .optional(),
    singleWindowEnteredOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'validation.invalidDate' })
      .nullable()
      .optional(),
    documentId: z.string().uuid().nullable().optional(),
    notes: z.string().trim().max(2000).nullable().optional(),
  })
  .superRefine((data, ctx) => {
    // When status is 'obtained', obtainedOn is required
    if (data.status === 'obtained' && !data.obtainedOn) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['obtainedOn'],
        message: 'authorisations.errors.obtainedOnRequired',
      });
    }

    // obtainedOn cannot be before requestedOn
    if (data.requestedOn && data.obtainedOn) {
      if (data.obtainedOn < data.requestedOn) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['obtainedOn'],
          message: 'authorisations.errors.obtainedBeforeRequested',
        });
      }
    }

    // expiresOn cannot be before obtainedOn
    if (data.obtainedOn && data.expiresOn) {
      if (data.expiresOn < data.obtainedOn) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['expiresOn'],
          message: 'authorisations.errors.expiresBeforeObtained',
        });
      }
    }
  });

export type AuthorisationFormInput = z.infer<typeof authorisationFormSchema>;
