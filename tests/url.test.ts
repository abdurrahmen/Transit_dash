import { describe, it, expect } from 'vitest';
import { safeNextUrl } from '@/lib/validation/url';

describe('safeNextUrl', () => {
  it('allows safe relative paths', () => {
    expect(safeNextUrl('/dashboard')).toBe('/dashboard');
    expect(safeNextUrl('/team?tab=signing')).toBe('/team?tab=signing');
    expect(safeNextUrl('/settings/firm')).toBe('/settings/firm');
  });

  it('rejects external protocol URLs', () => {
    expect(safeNextUrl('https://evil.com')).toBe('/dashboard');
    expect(safeNextUrl('http://evil.com')).toBe('/dashboard');
    expect(safeNextUrl('javascript:alert(1)')).toBe('/dashboard');
  });

  it('rejects protocol-relative and backslash URLs', () => {
    expect(safeNextUrl('//evil.com')).toBe('/dashboard');
    expect(safeNextUrl('///evil.com')).toBe('/dashboard');
    expect(safeNextUrl('/\\evil.com')).toBe('/dashboard');
    expect(safeNextUrl('\\evil.com')).toBe('/dashboard');
  });

  it('handles null, undefined and empty strings with fallback', () => {
    expect(safeNextUrl(null)).toBe('/dashboard');
    expect(safeNextUrl(undefined)).toBe('/dashboard');
    expect(safeNextUrl('')).toBe('/dashboard');
    expect(safeNextUrl(null, '/team')).toBe('/team');
  });
});
