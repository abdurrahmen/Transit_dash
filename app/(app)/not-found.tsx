import React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { FileQuestion } from 'lucide-react';

export default async function NotFound() {
  const t = await getTranslations('states');

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <FileQuestion className="size-6" />
      </div>
      <h2 className="text-xl font-bold tracking-tight">{t('notFoundTitle')}</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{t('notFoundDesc')}</p>
      <div className="mt-6">
        <Button asChild>
          <Link href="/dashboard">{t('backToDashboard')}</Link>
        </Button>
      </div>
    </div>
  );
}
