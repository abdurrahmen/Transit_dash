import { describe, it, expect } from 'vitest';
import {
  lodgeDeclarationSchema,
  confirmIncompleteSchema,
  declarationNotesSchema,
} from '@/lib/validation/files';
import { isBadRequired } from '@/lib/domain/rules';

describe('Declaration Validation Schemas', () => {
  describe('lodgeDeclarationSchema', () => {
    it('validates correct declaration data', () => {
      const res = lodgeDeclarationSchema.safeParse({
        declarationNo: '10203040/2026',
        lodgedOn: '2026-10-15',
      });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.declarationNo).toBe('10203040/2026');
        expect(res.data.lodgedOn).toBe('2026-10-15');
      }
    });

    it('trims leading and trailing whitespace from declaration number', () => {
      const res = lodgeDeclarationSchema.safeParse({
        declarationNo: '   DECL-9999   ',
        lodgedOn: '2026-10-15',
      });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.declarationNo).toBe('DECL-9999');
      }
    });

    it('rejects declaration number under 3 characters', () => {
      const res = lodgeDeclarationSchema.safeParse({
        declarationNo: 'AB',
        lodgedOn: '2026-10-15',
      });
      expect(res.success).toBe(false);
    });

    it('rejects declaration number over 30 characters', () => {
      const res = lodgeDeclarationSchema.safeParse({
        declarationNo: 'A'.repeat(31),
        lodgedOn: '2026-10-15',
      });
      expect(res.success).toBe(false);
    });

    it('rejects invalid date format', () => {
      const res = lodgeDeclarationSchema.safeParse({
        declarationNo: 'DECL-1234',
        lodgedOn: '15/10/2026',
      });
      expect(res.success).toBe(false);
    });
  });

  describe('confirmIncompleteSchema', () => {
    it('accepts reasons with 10 or more characters', () => {
      const res = confirmIncompleteSchema.safeParse({
        reason: 'Certificat phytosanitaire déjà présenté au guichet unique',
      });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.reason).toBe(
          'Certificat phytosanitaire déjà présenté au guichet unique'
        );
      }
    });

    it('rejects reasons under 10 characters after trimming', () => {
      const res = confirmIncompleteSchema.safeParse({
        reason: '   court   ',
      });
      expect(res.success).toBe(false);
    });
  });

  describe('declarationNotesSchema', () => {
    it('accepts valid notes or empty string', () => {
      expect(
        declarationNotesSchema.safeParse({ notes: 'Note importante' }).success
      ).toBe(true);
      expect(declarationNotesSchema.safeParse({ notes: '' }).success).toBe(true);
      expect(declarationNotesSchema.safeParse({ notes: null }).success).toBe(true);
    });
  });

  describe('BAD Required Rule Logic', () => {
    it('requires BAD if rule is on and lodging date is on or after bad_required_from', () => {
      expect(isBadRequired(true, '2026-09-21', '2026-09-21')).toBe(true);
      expect(isBadRequired(true, '2026-09-21', '2026-10-01')).toBe(true);
    });

    it('does not require BAD if lodging date is before bad_required_from', () => {
      expect(isBadRequired(true, '2026-09-21', '2026-09-20')).toBe(false);
      expect(isBadRequired(true, '2026-09-21', '2026-08-15')).toBe(false);
    });

    it('does not require BAD if rule is disabled regardless of date', () => {
      expect(isBadRequired(false, '2026-09-21', '2026-10-01')).toBe(false);
    });
  });
});
