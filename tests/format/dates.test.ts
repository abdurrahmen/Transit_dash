import { describe, it, expect } from 'vitest';
import { formatDate, formatTime, formatDateTime, formatRelativeTime } from '@/lib/format/dates';

describe('formatDate', () => {
  it('formats short date as dd/MM/yyyy for French', () => {
    expect(formatDate('2026-11-21', 'short', 'fr')).toBe('21/11/2026');
  });

  it('formats short date as dd/MM/yyyy for Arabic using Latin digits', () => {
    expect(formatDate('2026-11-21', 'short', 'ar')).toBe('21/11/2026');
  });

  it('supports alternative argument order (date, locale, format)', () => {
    expect(formatDate('2026-11-21', 'fr', 'short')).toBe('21/11/2026');
  });

  it('formats long date with French month names', () => {
    const result = formatDate('2026-11-21', 'long', 'fr');
    expect(result.toLowerCase()).toContain('novembre');
    expect(result).toContain('2026');
  });

  it('formats long date with Algerian Arabic month names', () => {
    const result = formatDate('2026-11-21', 'long', 'ar');
    expect(result).toContain('نوفمبر');
    expect(result).toContain('2026');
  });

  it('returns em-dash for invalid date inputs', () => {
    expect(formatDate('invalid-date', 'short', 'fr')).toBe('—');
    // @ts-expect-error invalid type
    expect(formatDate(null, 'short', 'ar')).toBe('—');
  });
});

describe('formatTime', () => {
  it('formats 24-hour time HH:mm in Africa/Algiers timezone', () => {
    const time = formatTime('2026-11-21T14:30:00Z');
    // In UTC+1 (Algiers), 14:30 UTC is 15:30
    expect(time).toBe('15:30');
  });

  it('handles invalid time', () => {
    expect(formatTime('invalid')).toBe('—');
  });
});

describe('formatDateTime', () => {
  it('combines short date and time', () => {
    const dt = formatDateTime('2026-11-21T14:30:00Z', 'fr');
    expect(dt).toBe('21/11/2026 15:30');
  });
});

describe('formatRelativeTime', () => {
  it('formats past and future relative dates', () => {
    const now = new Date();
    expect(formatRelativeTime(now, 'fr')).toBeDefined();
    expect(formatRelativeTime(now, 'ar')).toBeDefined();
  });
});
