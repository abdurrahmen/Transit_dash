import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { FileQuestion } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default async function AuthNotFound() {
  const t = await getTranslations('states');
  const tAuth = await getTranslations('auth');

  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <FileQuestion className="size-6" />
      </div>
      <h2 className="text-xl font-bold tracking-tight">{t('notFoundTitle')}</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{t('notFoundDesc')}</p>
      <div className="mt-6">
        <Button asChild>
          <Link href="/login">{tAuth('signIn')}</Link>
        </Button>
      </div>
    </div>
  );
}
