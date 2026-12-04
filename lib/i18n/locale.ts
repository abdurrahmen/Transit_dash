export const LOCALES = ['fr', 'ar'] as const;

export type Locale = (typeof LOCALES)[number];

/**
 * Resolves an untrusted locale value (cookie, form field, etc.) to a supported Locale.
 * Falls back to 'fr' for any missing or unsupported value.
 */
export function resolveLocale(value: unknown): Locale {
  if (typeof value === 'string' && (LOCALES as readonly string[]).includes(value)) {
    return value as Locale;
  }
  return 'fr';
}
