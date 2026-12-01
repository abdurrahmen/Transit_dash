'use client';

import { useTranslations } from 'next-intl';

/**
 * Hook to translate error keys (e.g. 'errors.rpc.last_owner' or 'validation.roles_required')
 * with graceful fallback to 'errors.generic'.
 */
export function useErrorMessage() {
  const t = useTranslations();

  return (errorKey: string | null | undefined): string => {
    if (!errorKey) return t('errors.generic');

    try {
      const key = errorKey as Parameters<typeof t.has>[0];
      if (t.has(key)) {
        return t(key);
      }
    } catch {
      // Fall through to fallback
    }

    return t('errors.generic');
  };
}
