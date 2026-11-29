'use client';

import React, { useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

export function ClientListToolbar() {
  const t = useTranslations('clients');
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const currentQ = searchParams.get('q') || '';
  const currentArchived = searchParams.get('archived') === 'true';

  const updateParams = (newParams: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, val] of Object.entries(newParams)) {
      if (val === null || val === '') {
        params.delete(key);
      } else {
        params.set(key, val);
      }
    }
    startTransition(() => {
      router.push(`/clients?${params.toString()}`);
    });
  };

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
      <div className="flex-1 max-w-md">
        <Input
          type="search"
          defaultValue={currentQ}
          placeholder={t('searchPlaceholder')}
          onChange={(e) => {
            const val = e.target.value.trim();
            updateParams({ q: val || null });
          }}
          className="w-full"
        />
      </div>

      <div className="flex items-center gap-2">
        <Switch
          id="show-archived"
          checked={currentArchived}
          onCheckedChange={(checked) => {
            updateParams({ archived: checked ? 'true' : null });
          }}
        />
        <Label htmlFor="show-archived" className="cursor-pointer text-sm font-normal">
          {t('showArchived')}
        </Label>
      </div>
    </div>
  );
}
