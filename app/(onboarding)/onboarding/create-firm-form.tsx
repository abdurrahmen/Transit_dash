'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { PhoneField } from '@/components/ui/phone-field';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { createFirmAction } from '../actions';
import { useErrorMessage } from '@/lib/use-error-message';

export function CreateFirmForm() {
  const t = useTranslations('onboarding');
  const getErrorMessage = useErrorMessage();
  const router = useRouter();

  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createFirmAction(formData);
      if (!res.ok) {
        const msg = getErrorMessage(res.error);
        setError(msg);
        toast.error(msg);
      } else {
        toast.success(t('createBtn'));
        router.push('/dashboard');
        router.refresh();
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-2">
        <Label htmlFor="name">{t('firmName')}</Label>
        <Input
          id="name"
          name="name"
          type="text"
          required
          placeholder={t('firmNamePlaceholder')}
          disabled={isPending}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="city">{t('city')}</Label>
          <Input
            id="city"
            name="city"
            type="text"
            placeholder={t('cityPlaceholder')}
            disabled={isPending}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">{t('phone')}</Label>
          <PhoneField id="phone" name="phone" disabled={isPending} />
        </div>
      </div>

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? '...' : t('createBtn')}
      </Button>
    </form>
  );
}
