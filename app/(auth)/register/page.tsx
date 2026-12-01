'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { PhoneField } from '@/components/ui/phone-field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { signUpAction } from '../actions';
import { useErrorMessage } from '@/lib/use-error-message';

export default function RegisterPage() {
  const t = useTranslations('auth');
  const tLang = useTranslations('language');
  const getErrorMessage = useErrorMessage();

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [locale, setLocale] = useState('fr');
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.set('locale', locale);

    startTransition(async () => {
      const res = await signUpAction(formData);
      if (!res.ok) {
        const msg = getErrorMessage(res.error);
        setError(msg);
        toast.error(msg);
      } else {
        setSuccess(true);
        toast.success(t('registerSubtitle'));
      }
    });
  };

  if (success) {
    return (
      <Card className="shadow-lg border-border">
        <CardHeader>
          <CardTitle className="text-xl font-bold">{t('registerTitle')}</CardTitle>
          <CardDescription>{t('resetSent')}</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild className="w-full">
            <Link href="/login">{t('signIn')}</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg border-border">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-bold">{t('registerTitle')}</CardTitle>
        <CardDescription>{t('registerSubtitle')}</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="full_name">{t('fullName')}</Label>
            <Input
              id="full_name"
              name="full_name"
              type="text"
              required
              placeholder={t('fullNamePlaceholder')}
              disabled={isPending}
            />
          </div>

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

          <div className="space-y-2">
            <Label htmlFor="phone">{t('phone')}</Label>
            <PhoneField
              id="phone"
              name="phone"
              disabled={isPending}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">{t('password')}</Label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              dir="ltr"
              disabled={isPending}
            />
          </div>

          <div className="space-y-2">
            <Label>{t('locale')}</Label>
            <Select value={locale} onValueChange={setLocale} disabled={isPending}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fr">{tLang('french')}</SelectItem>
                <SelectItem value="ar">{tLang('arabic')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? '...' : t('signUp')}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            {t('haveAccount')}{' '}
            <Link href="/login" className="text-primary hover:underline font-medium">
              {t('signIn')}
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
