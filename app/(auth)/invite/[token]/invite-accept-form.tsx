'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { acceptInviteAction } from '../../actions';
import { useErrorMessage } from '@/lib/use-error-message';

export function InviteAcceptForm({ token }: { token: string }) {
  const t = useTranslations('invite');
  const getErrorMessage = useErrorMessage();
  const router = useRouter();

  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleAccept = () => {
    setError(null);
    startTransition(async () => {
      const res = await acceptInviteAction(token);
      if (!res.ok) {
        const msg = getErrorMessage(res.error);
        setError(msg);
        toast.error(msg);
      } else {
        toast.success(t('accept'));
        router.push('/dashboard');
        router.refresh();
      }
    });
  };

  return (
    <div className="w-full space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <Button onClick={handleAccept} disabled={isPending} className="w-full">
        {isPending ? '...' : t('accept')}
      </Button>
    </div>
  );
}
