'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { forgotPasswordAction } from '../actions';
import { useErrorMessage } from '@/lib/use-error-message';

export default function ForgotPasswordPage() {
  const t = useTranslations('auth');
  const getErrorMessage = useErrorMessage();

  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await forgotPasswordAction(formData);
      if (!res.ok) {
        const msg = getErrorMessage(res.error);
        setError(msg);
        toast.error(msg);
      } else {
        setSubmitted(true);
        toast.success(t('resetSent'));
      }
    });
  };

  return (
    <Card className="shadow-lg border-border">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-bold">{t('forgotTitle')}</CardTitle>
        <CardDescription>{t('forgotSubtitle')}</CardDescription>
      </CardHeader>
      {submitted ? (
        <CardContent className="space-y-4">
          <Alert>
            <AlertDescription>{t('resetSent')}</AlertDescription>
          </Alert>
          <Button asChild className="w-full mt-4">
            <Link href="/login">{t('signIn')}</Link>
          </Button>
        </CardContent>
      ) : (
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
                required
                dir="ltr"
                placeholder={t('emailPlaceholder')}
                disabled={isPending}
              />
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-3">
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? '...' : t('sendResetLink')}
            </Button>

            <Button asChild variant="ghost" className="w-full">
              <Link href="/login">{t('signIn')}</Link>
            </Button>
          </CardFooter>
        </form>
      )}
    </Card>
  );
}
