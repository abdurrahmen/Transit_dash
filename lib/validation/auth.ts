import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('validation.email_invalid'),
  password: z.string().min(10, 'validation.password_min'),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  full_name: z.string().trim().min(2, 'validation.name_required'),
  email: z.string().trim().email('validation.email_invalid'),
  password: z.string().min(10, 'validation.password_min'),
  phone: z.string().trim().optional(),
  locale: z.enum(['fr', 'ar']).default('fr'),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('validation.email_invalid'),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: z.string().min(10, 'validation.password_min'),
    confirm_password: z.string().min(10, 'validation.password_min'),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'validation.passwords_must_match',
    path: ['confirm_password'],
  });

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const updateProfileSchema = z.object({
  full_name: z.string().trim().min(2, 'validation.name_required'),
  phone: z.string().trim().optional(),
  locale: z.enum(['fr', 'ar']),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const changePasswordSchema = z
  .object({
    password: z.string().min(10, 'validation.password_min'),
    confirm_password: z.string().min(10, 'validation.password_min'),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'validation.passwords_must_match',
    path: ['confirm_password'],
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

