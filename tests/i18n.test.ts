import { describe, it, expect } from 'vitest';
import fr from '../messages/fr.json';
import ar from '../messages/ar.json';

function getLeafEntries(
  obj: Record<string, unknown>,
  prefix = '',
): [string, unknown][] {
  let entries: [string, unknown][] = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      entries = entries.concat(
        getLeafEntries(value as Record<string, unknown>, fullKey),
      );
    } else {
      entries.push([fullKey, value]);
    }
  }
  return entries.sort(([a], [b]) => a.localeCompare(b));
}

function getLeafKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return getLeafEntries(obj, prefix).map(([key]) => key);
}

describe('Internationalization parity', () => {
  it('has identical keys in French and Arabic dictionaries', () => {
    const frKeys = getLeafKeys(fr);
    const arKeys = getLeafKeys(ar);

    const missingInAr = frKeys.filter((k) => !arKeys.includes(k));
    const missingInFr = arKeys.filter((k) => !frKeys.includes(k));

    expect(missingInAr).toEqual([]);
    expect(missingInFr).toEqual([]);
    expect(frKeys.length).toBeGreaterThan(50);
  });

  it('includes one, two, few, many, and other forms on every Arabic plural message', () => {
    const requiredForms = ['one', 'two', 'few', 'many', 'other'] as const;
    const arEntries = getLeafEntries(ar);
    const failures: string[] = [];

    for (const [key, value] of arEntries) {
      if (typeof value !== 'string' || !value.includes(', plural,')) {
        continue;
      }

      for (const form of requiredForms) {
        const formPattern = new RegExp(`\\b${form}\\s*\\{`);
        if (!formPattern.test(value)) {
          failures.push(`${key}: missing Arabic plural form "${form}"`);
        }
      }
    }

    expect(failures).toEqual([]);
  });
});
