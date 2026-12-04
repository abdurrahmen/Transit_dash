import { describe, it, expect } from 'vitest';
import { safeNextPath } from '@/lib/validation/url';

describe('safeNextPath', () => {
  it('allows safe relative paths and preserves query strings', () => {
    expect(safeNextPath('/dashboard')).toBe('/dashboard');
    expect(safeNextPath('/files?q=1')).toBe('/files?q=1');
    expect(safeNextPath('/team?tab=signing')).toBe('/team?tab=signing');
    expect(safeNextPath('/settings/firm')).toBe('/settings/firm');
  });

  it('strips hash fragments and returns pathname + search', () => {
    expect(safeNextPath('/files?q=1#section')).toBe('/files?q=1');
  });

  it('rejects external protocol URLs', () => {
    expect(safeNextPath('https://evil.com')).toBe('/dashboard');
    expect(safeNextPath('http://evil.com')).toBe('/dashboard');
    expect(safeNextPath('http://localhost/dashboard')).toBe('/dashboard');
    expect(safeNextPath('javascript:alert(1)')).toBe('/dashboard');
  });

  it('rejects protocol-relative and backslash URLs', () => {
    expect(safeNextPath('//evil.com')).toBe('/dashboard');
    expect(safeNextPath('///evil.com')).toBe('/dashboard');
    expect(safeNextPath('/\\evil.com')).toBe('/dashboard');
    expect(safeNextPath('\\evil.com')).toBe('/dashboard');
  });

  it('rejects ASCII control characters including tab, newline, and carriage return', () => {
    expect(safeNextPath('/\t/evil.com')).toBe('/dashboard');
    expect(safeNextPath('/\n/evil.com')).toBe('/dashboard');
    expect(safeNextPath('/\r/evil.com')).toBe('/dashboard');
    expect(safeNextPath('/files\x00evil')).toBe('/dashboard');
    expect(safeNextPath('/files\x7fevil')).toBe('/dashboard');
  });

  it('handles null, undefined, and empty strings with fallback', () => {
    expect(safeNextPath(null)).toBe('/dashboard');
    expect(safeNextPath(undefined)).toBe('/dashboard');
    expect(safeNextPath('')).toBe('/dashboard');
    expect(safeNextPath(null, '/team')).toBe('/team');
  });
});
