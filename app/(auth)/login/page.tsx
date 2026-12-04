'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { signInAction } from '../actions';
import { useErrorMessage } from '@/lib/use-error-message';

export default function LoginPage() {
  const t = useTranslations('auth');
  const getErrorMessage = useErrorMessage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get('next');
  const errorParam = searchParams.get('error');

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [dismissedUrlError, setDismissedUrlError] = useState(false);
  const [isPending, startTransition] = useTransition();

  const urlError =
    !dismissedUrlError && errorParam === 'auth_confirmation_failed'
      ? t('confirmationFailed')
      : null;
  const error = submitError ?? urlError;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    setDismissedUrlError(true);
    const formData = new FormData(e.currentTarget);
    if (next) formData.set('next', next);

    startTransition(async () => {
      const res = await signInAction(formData);
      if (!res.ok) {
        const msg = getErrorMessage(res.error);
        setSubmitError(msg);
        toast.error(msg);
      } else {
        toast.success(t('signIn'));
        router.push(res.data.nextUrl);
        router.refresh();
      }
    });
  };

  return (
    <Card className="shadow-lg border-border">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-bold">{t('loginTitle')}</CardTitle>
        <CardDescription>{t('loginSubtitle')}</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="email">{t('email')}</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              dir="ltr"
              placeholder={t('emailPlaceholder')}
              disabled={isPending}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">{t('password')}</Label>
              <Link
                href="/forgot-password"
                className="text-xs text-primary hover:underline"
              >
                {t('forgotPassword')}
              </Link>
            </div>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              dir="ltr"
              disabled={isPending}
            />
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? '...' : t('signIn')}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            {t('noAccount')}{' '}
            <Link href="/register" className="text-primary hover:underline font-medium">
              {t('signUp')}
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
