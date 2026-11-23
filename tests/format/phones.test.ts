import { describe, it, expect } from 'vitest';
import { formatPhone, isValidAlgerianPhone, toE164 } from '@/lib/format/phones';

describe('formatPhone', () => {
  it('formats E.164 Algerian mobile number to national display format', () => {
    expect(formatPhone('+213550123456')).toBe('0550 12 34 56');
  });

  it('formats landline number to national format', () => {
    expect(formatPhone('+21321234567')).toBe('021 23 45 67');
  });

  it('returns original input for invalid phone numbers', () => {
    expect(formatPhone('not-a-number')).toBe('not-a-number');
    expect(formatPhone('')).toBe('');
  });
});

describe('isValidAlgerianPhone', () => {
  it('validates mobile and landline Algerian numbers', () => {
    expect(isValidAlgerianPhone('+213550123456')).toBe(true);
    expect(isValidAlgerianPhone('0550123456')).toBe(true);
    expect(isValidAlgerianPhone('+1234567890')).toBe(false);
    expect(isValidAlgerianPhone('invalid')).toBe(false);
  });
});

describe('toE164', () => {
  it('converts national format to E.164 format', () => {
    expect(toE164('0550 12 34 56')).toBe('+213550123456');
    expect(toE164('0550123456')).toBe('+213550123456');
  });

  it('returns original if invalid', () => {
    expect(toE164('invalid')).toBe('invalid');
  });
});
