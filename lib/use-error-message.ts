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
      // Check if key exists in translations
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if (t.has(errorKey as any)) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return t(errorKey as any);
      }
    } catch {
      // Fall through to fallback
    }

    return t('errors.generic');
  };
}
