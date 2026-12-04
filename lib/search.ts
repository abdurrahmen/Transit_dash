/**
 * Search query normalization and LIKE pattern escaping.
 * Mirrors PostgreSQL `private.norm(text)`:
 * `lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(p_text, '')))`.
 */

/**
 * Normalizes a user search string the same way PostgreSQL builds `search_text`:
 * trims whitespace, strips Latin combining accents, expands French/Latin ligatures,
 * recomposes to NFC so Arabic characters stay identical to SQL-indexed text,
 * and converts to lowercase.
 */
export function normalizeSearchQuery(input: string): string {
  return input
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/ß/g, 'ss');
}

/**
 * Escapes PostgreSQL LIKE/ILIKE wildcards (`\`, `%`, `_`).
 */
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

/**
 * Builds a normalized, wildcard-escaped ILIKE pattern (`%...%`) for `search_text`.
 * Returns `null` when the input is empty or whitespace-only.
 */
export function buildSearchPattern(input: string | null | undefined): string | null {
  if (!input) {
    return null;
  }

  const normalized = normalizeSearchQuery(input);
  if (!normalized) {
    return null;
  }

  return `%${escapeLikePattern(normalized)}%`;
}
