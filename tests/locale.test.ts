import { describe, it, expect } from 'vitest';
import { LOCALES, resolveLocale } from '@/lib/i18n/locale';

describe('resolveLocale', () => {
  it('exports supported locales', () => {
    expect(LOCALES).toEqual(['fr', 'ar']);
  });

  it('returns supported locales unchanged', () => {
    expect(resolveLocale('fr')).toBe('fr');
    expect(resolveLocale('ar')).toBe('ar');
  });

  it('falls back to fr for unsupported or unsafe values', () => {
    expect(resolveLocale('en')).toBe('fr');
    expect(resolveLocale('../x')).toBe('fr');
    expect(resolveLocale('FR')).toBe('fr');
    expect(resolveLocale('')).toBe('fr');
    expect(resolveLocale(null)).toBe('fr');
    expect(resolveLocale(undefined)).toBe('fr');
    expect(resolveLocale(123)).toBe('fr');
  });
});
