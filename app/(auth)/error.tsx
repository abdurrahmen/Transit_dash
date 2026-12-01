'use client';

import React, { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { ErrorState } from '@/components/ui/error-state';

export default function AuthErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const t = useTranslations('states');

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[40vh] items-center justify-center p-4">
      <ErrorState
        title={t('errorTitle')}
        message={error.message || t('errorTitle')}
        retryLabel={t('retry')}
        onRetry={retry}
      />
    </div>
  );
}
