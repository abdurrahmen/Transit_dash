import { describe, it, expect } from 'vitest';
import {
  buildSearchPattern,
  escapeLikePattern,
  normalizeSearchQuery,
} from '@/lib/search';

describe('search normalization and escaping', () => {
  it('normalizes accented Latin characters and case identically to SQL private.norm', () => {
    expect(normalizeSearchQuery('Société')).toBe('societe');
    expect(normalizeSearchQuery('societe')).toBe('societe');
    expect(buildSearchPattern('Société')).toBe('%societe%');
    expect(buildSearchPattern('societe')).toBe('%societe%');
    expect(normalizeSearchQuery('  ÉQUIPEMENTS & Œuvre  ')).toBe('equipements & oeuvre');
  });

  it('preserves NFC Arabic characters matching PostgreSQL extensions.unaccent', () => {
    expect(normalizeSearchQuery('أحمد')).toBe('أحمد');
    expect(buildSearchPattern('أحمد')).toBe('%أحمد%');
  });

  it('escapes %, _, and backslash LIKE wildcards', () => {
    expect(escapeLikePattern('100%')).toBe('100\\%');
    expect(escapeLikePattern('a_b')).toBe('a\\_b');
    expect(escapeLikePattern('a\\b')).toBe('a\\\\b');
    expect(buildSearchPattern('100%')).toBe('%100\\%%');
    expect(buildSearchPattern('a_b')).toBe('%a\\_b%');
    expect(buildSearchPattern('a\\b%c_d')).toBe('%a\\\\b\\%c\\_d%');
  });

  it('returns null for empty or whitespace-only queries', () => {
    expect(buildSearchPattern('')).toBeNull();
    expect(buildSearchPattern('   ')).toBeNull();
    expect(buildSearchPattern(null)).toBeNull();
    expect(buildSearchPattern(undefined)).toBeNull();
  });
});
