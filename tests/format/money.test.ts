import { describe, it, expect } from 'vitest';
import { formatMoney, formatCurrency } from '@/lib/format/money';

describe('formatMoney', () => {
  it('formats positive dinar amounts in French', () => {
    const result = formatMoney(1250000, 'fr');
    expect(result).toMatch(/1[\s\u202F]250[\s\u202F]000,00 DA/);
  });

  it('formats positive dinar amounts in Arabic', () => {
    const result = formatMoney(1250000, 'ar');
    expect(result).toMatch(/1[\s\u202F]250[\s\u202F]000,00 د\.ج/);
  });

  it('formats zero correctly', () => {
    expect(formatMoney(0, 'fr')).toBe('0,00 DA');
    expect(formatMoney(0, 'ar')).toBe('0,00 د.ج');
  });

  it('formats negative amounts correctly', () => {
    const result = formatMoney(-1234.56, 'fr');
    expect(result).toMatch(/-1[\s\u202F]234,56 DA/);
  });

  it('handles invalid inputs gracefully', () => {
    expect(formatMoney(NaN, 'fr')).toBe('0,00 DA');
    expect(formatMoney(null as unknown as number, 'ar')).toBe('0,00 د.ج');
  });
});

describe('formatCurrency', () => {
  it('formats non-DZD currencies with ISO code', () => {
    const result = formatCurrency(12400, 'USD', 'fr');
    expect(result).toMatch(/12[\s\u202F]400,00 USD/);
  });

  it('handles invalid values for other currencies', () => {
    expect(formatCurrency(NaN, 'EUR', 'fr')).toBe('0,00 EUR');
  });
});
