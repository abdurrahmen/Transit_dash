'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

/**
 * Accessible Skip-to-Content link.
 * First focusable element on every page; visible only on keyboard focus.
 */
export function SkipLink() {
  const t = useTranslations('common');

  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:start-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
    >
      {t('skipToContent', { defaultMessage: 'Aller au contenu principal' })}
    </a>
  );
}
