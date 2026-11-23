import { describe, it, expect } from 'vitest';
import { formatFileSize, parseFileSize } from '@/lib/format/file-sizes';

describe('formatFileSize', () => {
  it('formats bytes in French', () => {
    expect(formatFileSize(500, 'fr')).toBe('500 o');
    expect(formatFileSize(1024, 'fr')).toMatch(/1,00 Ko/);
    expect(formatFileSize(1048576, 'fr')).toMatch(/1,00 Mo/);
    expect(formatFileSize(1073741824, 'fr')).toMatch(/1,00 Go/);
  });

  it('formats bytes in Arabic with Arabic unit labels', () => {
    expect(formatFileSize(500, 'ar')).toBe('500 بايت');
    expect(formatFileSize(1024, 'ar')).toMatch(/1,00 كب/);
    expect(formatFileSize(1048576, 'ar')).toMatch(/1,00 مب/);
  });

  it('handles zero and invalid inputs', () => {
    expect(formatFileSize(0, 'fr')).toBe('0 o');
    expect(formatFileSize(0, 'ar')).toBe('0 بايت');
    expect(formatFileSize(-10, 'fr')).toBe('0 o');
  });
});

describe('parseFileSize', () => {
  it('parses formatted size back to bytes', () => {
    expect(parseFileSize('1024 o')).toBe(1024);
    expect(parseFileSize('1 Ko')).toBe(1024);
    expect(parseFileSize('1 Mo')).toBe(1048576);
  });

  it('returns null for unparseable input', () => {
    expect(parseFileSize('invalid')).toBeNull();
  });
});
