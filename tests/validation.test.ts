import { describe, it, expect } from 'vitest';
import {
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  changePasswordSchema,
} from '@/lib/validation/auth';
import { createFirmSchema } from '@/lib/validation/firm';
import { inviteMemberSchema, upsertDelegateSchema } from '@/lib/validation/team';
import { createClientSchema } from '@/lib/validation/client';
import { businessRulesSchema } from '@/lib/validation/rules';
import { productFamilySchema, documentTypeSchema } from '@/lib/validation/checklists';
import {
  createFileSchema,
  containerSchema,
  deliveryOrderSchema,
  channelSchema,
  cancelFileSchema,
} from '@/lib/validation/files';

describe('Validation Schemas', () => {
  it('validates login input', () => {
    expect(loginSchema.safeParse({ email: 'broker@transit.dz', password: 'secretpassword' }).success).toBe(true);
    expect(loginSchema.safeParse({ email: 'broker@transit.dz', password: '123456789' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: 'bad-email', password: '123' }).success).toBe(false);
  });

  it('validates register input', () => {
    const valid = registerSchema.safeParse({
      full_name: 'Karim Benali',
      email: 'karim@transit.dz',
      password: 'password123',
      locale: 'fr',
    });
    expect(valid.success).toBe(true);
    expect(
      registerSchema.safeParse({
        full_name: 'Karim Benali',
        email: 'karim@transit.dz',
        password: 'shortpass',
        locale: 'fr',
      }).success,
    ).toBe(false);
  });

  it('requires at least 10 characters and matching passwords for reset and change password', () => {
    expect(resetPasswordSchema.safeParse({ password: 'secretpass', confirm_password: 'secretpass' }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ password: 'secret123', confirm_password: 'secret123' }).success).toBe(false);
    expect(resetPasswordSchema.safeParse({ password: 'secretpass', confirm_password: 'different1' }).success).toBe(false);
    expect(changePasswordSchema.safeParse({ password: 'secretpass', confirm_password: 'secretpass' }).success).toBe(true);
    expect(changePasswordSchema.safeParse({ password: 'secret123', confirm_password: 'secret123' }).success).toBe(false);
  });

  it('validates create firm input', () => {
    expect(createFirmSchema.safeParse({ name: 'Transit Express', city: 'Alger' }).success).toBe(true);
    expect(createFirmSchema.safeParse({ name: ' ' }).success).toBe(false);
  });

  it('validates invite member input requiring at least one role', () => {
    expect(inviteMemberSchema.safeParse({ role_keys: ['declarant'], expires_in_days: 7 }).success).toBe(true);
    expect(inviteMemberSchema.safeParse({ role_keys: [] }).success).toBe(false);
  });

  it('validates delegate upsert schema', () => {
    const valid = upsertDelegateSchema.safeParse({
      membership_id: '123e4567-e89b-12d3-a456-426614174000',
      kind: 'delegate',
      tasks: ['sign_declarations'],
      customs_reference: 'DEC-2026-001',
      declared_on: '2026-01-15',
    });
    expect(valid.success).toBe(true);
  });

  it('validates client input and restricts NIF and NIS to digits only', () => {
    expect(createClientSchema.safeParse({ name: 'Client SARL', nif: '123456789012345' }).success).toBe(true);
    expect(createClientSchema.safeParse({ name: 'Client SARL', nif: '12345ABC' }).success).toBe(false);
    expect(createClientSchema.safeParse({ name: '', nif: '12345' }).success).toBe(false);
  });

  it('validates business rules schema ranges', () => {
    const valid = businessRulesSchema.safeParse({
      declaration_window_days: 21,
      temporary_storage_days: 21,
      removal_after_release_days: 15,
      deadline_warning_days: 3,
      authorisation_warning_days: 15,
      delegate_notice_days: 8,
      bad_required_before_declaration: true,
      bad_required_from: '2026-09-21',
      undeclared_may_prepare: true,
      file_number_prefix: 'DT',
    });
    expect(valid.success).toBe(true);

    // Out of range days
    expect(
      businessRulesSchema.safeParse({
        declaration_window_days: 400, // max 365
        temporary_storage_days: 21,
        removal_after_release_days: 15,
        deadline_warning_days: 3,
        authorisation_warning_days: 15,
        delegate_notice_days: 8,
        bad_required_before_declaration: true,
        bad_required_from: '2026-09-21',
        undeclared_may_prepare: true,
        file_number_prefix: 'DT',
      }).success,
    ).toBe(false);

    // Invalid prefix
    expect(
      businessRulesSchema.safeParse({
        declaration_window_days: 21,
        temporary_storage_days: 21,
        removal_after_release_days: 15,
        deadline_warning_days: 3,
        authorisation_warning_days: 15,
        delegate_notice_days: 8,
        bad_required_before_declaration: true,
        bad_required_from: '2026-09-21',
        undeclared_may_prepare: true,
        file_number_prefix: 'dt', // lowercase
      }).success,
    ).toBe(false);
  });

  it('validates checklist schemas', () => {
    expect(productFamilySchema.safeParse({ name: 'Marchandises générales' }).success).toBe(true);
    expect(productFamilySchema.safeParse({ name: '' }).success).toBe(false);
    expect(documentTypeSchema.safeParse({ name: 'Connaissement', scope: 'file' }).success).toBe(true);
    expect(documentTypeSchema.safeParse({ name: 'Mandat', scope: 'invalid' }).success).toBe(false);
  });

  it('validates file creation schema', () => {
    const valid = {
      clientId: '123e4567-e89b-12d3-a456-426614174000',
      productFamilyId: '123e4567-e89b-12d3-a456-426614174001',
      goodsDescription: 'Machines industrielles',
      stage: 'pre_domiciliation',
    };
    expect(createFileSchema.safeParse(valid).success).toBe(true);
    expect(createFileSchema.safeParse({ ...valid, goodsDescription: '' }).success).toBe(false);
    expect(createFileSchema.safeParse({ ...valid, clientId: 'not-a-uuid' }).success).toBe(false);
  });

  it('validates container and delivery order schemas', () => {
    expect(containerSchema.safeParse({ containerNo: 'MSCU1234567' }).success).toBe(true);
    expect(containerSchema.safeParse({ containerNo: '' }).success).toBe(false);

    expect(
      deliveryOrderSchema.safeParse({ number: 'BAD-2026-99', receivedOn: '2026-11-20' }).success
    ).toBe(true);
    expect(
      deliveryOrderSchema.safeParse({ number: '', receivedOn: '2026-11-20' }).success
    ).toBe(false);
    expect(
      deliveryOrderSchema.safeParse({ number: 'BAD-1', receivedOn: 'invalid-date' }).success
    ).toBe(false);
  });

  it('validates channel and cancel file schemas', () => {
    expect(channelSchema.safeParse({ channel: 'green' }).success).toBe(true);
    expect(channelSchema.safeParse({ channel: 'orange', inspectionOn: '2026-11-22' }).success).toBe(
      true
    );
    expect(channelSchema.safeParse({ channel: 'blue' }).success).toBe(false);

    expect(cancelFileSchema.safeParse({ reason: 'Annulation demandée par le client' }).success).toBe(
      true
    );
    expect(cancelFileSchema.safeParse({ reason: '' }).success).toBe(false);
  });
});

