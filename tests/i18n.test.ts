import { describe, it, expect } from 'vitest';
import fr from '../messages/fr.json';
import ar from '../messages/ar.json';

function getLeafKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  let keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      keys = keys.concat(getLeafKeys(value as Record<string, unknown>, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys.sort();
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
});
