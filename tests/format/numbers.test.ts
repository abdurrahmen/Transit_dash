import { describe, it, expect } from 'vitest';
import { formatNumber, formatPercentage } from '@/lib/format/numbers';

describe('formatNumber', () => {
  it('formats large integers with thousand separators using narrow space', () => {
    const result = formatNumber(1234567, 'fr');
    expect(result).toMatch(/1[\s\u202F]234[\s\u202F]567/);
  });

  it('formats decimals with comma', () => {
    const result = formatNumber(1234.56, 'fr', 2);
    expect(result).toMatch(/1[\s\u202F]234,56/);
  });

  it('uses same numeric format for Arabic locale', () => {
    const resultFr = formatNumber(1234567, 'fr');
    const resultAr = formatNumber(1234567, 'ar');
    expect(resultAr).toBe(resultFr);
  });

  it('handles negative numbers and zero', () => {
    expect(formatNumber(0, 'fr')).toBe('0');
    expect(formatNumber(-1234, 'fr')).toMatch(/-1[\s\u202F]234/);
  });

  it('handles invalid inputs', () => {
    expect(formatNumber(NaN, 'fr')).toBe('0');
  });
});

describe('formatPercentage', () => {
  it('formats percentages correctly', () => {
    expect(formatPercentage(0.5, 'fr')).toMatch(/50[\s\u202F]?%/);
    expect(formatPercentage(0.8542, 'fr', 2)).toMatch(/85,42[\s\u202F]?%/);
  });
});
