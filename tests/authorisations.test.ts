import { describe, it, expect } from 'vitest';
import {
  authorisationFormSchema,
} from '@/lib/validation/authorisations';
import {
  AUTHORISATION_KINDS,
  getAuthorisationKindLabel,
} from '@/lib/domain/authorisation-kinds';

describe('Authorisations Domain & Validation', () => {
  it('has valid kind suggestions in French and Arabic', () => {
    expect(AUTHORISATION_KINDS.length).toBeGreaterThanOrEqual(6);
    expect(getAuthorisationKindLabel('phytosanitary_certificate', 'fr')).toBe('Certificat phytosanitaire');
    expect(getAuthorisationKindLabel('phytosanitary_certificate', 'ar')).toBe('شهادة الصحة النباتية');
    expect(getAuthorisationKindLabel('Custom Certificate', 'fr')).toBe('Custom Certificate');
  });

  it('validates a valid to_request authorisation', () => {
    const valid = authorisationFormSchema.safeParse({
      clientId: '123e4567-e89b-12d3-a456-426614174000',
      kind: 'import_licence',
      status: 'to_request',
    });
    expect(valid.success).toBe(true);
  });

  it('fails if obtained status is missing obtainedOn date', () => {
    const res = authorisationFormSchema.safeParse({
      clientId: '123e4567-e89b-12d3-a456-426614174000',
      kind: 'import_licence',
      status: 'obtained',
      // obtainedOn omitted
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues.some((i) => i.path.includes('obtainedOn'))).toBe(true);
    }
  });

  it('fails if obtainedOn is before requestedOn', () => {
    const res = authorisationFormSchema.safeParse({
      clientId: '123e4567-e89b-12d3-a456-426614174000',
      kind: 'import_licence',
      status: 'obtained',
      requestedOn: '2026-11-20',
      obtainedOn: '2026-11-15',
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues.some((i) => i.path.includes('obtainedOn'))).toBe(true);
    }
  });

  it('fails if expiresOn is before obtainedOn', () => {
    const res = authorisationFormSchema.safeParse({
      clientId: '123e4567-e89b-12d3-a456-426614174000',
      kind: 'import_licence',
      status: 'obtained',
      obtainedOn: '2026-11-20',
      expiresOn: '2026-11-10',
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues.some((i) => i.path.includes('expiresOn'))).toBe(true);
    }
  });

  it('passes for complete valid obtained authorisation with scan attachment', () => {
    const valid = authorisationFormSchema.safeParse({
      clientId: '123e4567-e89b-12d3-a456-426614174000',
      fileId: '223e4567-e89b-12d3-a456-426614174000',
      kind: 'phytosanitary_certificate',
      issuingBody: 'Ministère de l’Agriculture',
      reference: 'PH-2026-99',
      status: 'obtained',
      requestedOn: '2026-11-01',
      obtainedOn: '2026-11-15',
      expiresOn: '2026-12-15',
      singleWindowEnteredOn: '2026-11-16',
      documentId: '333e4567-e89b-12d3-a456-426614174000',
      notes: 'Certificat conforme',
    });
    expect(valid.success).toBe(true);
  });
});
