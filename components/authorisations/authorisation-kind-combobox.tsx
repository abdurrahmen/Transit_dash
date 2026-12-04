'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Check, ChevronsUpDown, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import {
  AUTHORISATION_KINDS,
  getAuthorisationKindLabel,
} from '@/lib/domain/authorisation-kinds';
import type { Locale } from '@/lib/i18n/locale';

interface AuthorisationKindComboboxProps {
  kind: string;
  onChangeKind: (kind: string) => void;
  locale: Locale;
  canWrite: boolean;
  errorMessage?: string;
}

export function AuthorisationKindCombobox({
  kind,
  onChangeKind,
  locale,
  canWrite,
  errorMessage,
}: AuthorisationKindComboboxProps) {
  const t = useTranslations('authorisations');
  const [kindOpen, setKindOpen] = React.useState(false);
  const [kindSearch, setKindSearch] = React.useState('');

  const filteredKinds = AUTHORISATION_KINDS.filter((k) => {
    const label = locale === 'ar' ? k.labelAr : k.labelFr;
    return (
      label.toLowerCase().includes(kindSearch.toLowerCase()) ||
      k.key.toLowerCase().includes(kindSearch.toLowerCase())
    );
  });

  const hasExactMatch = filteredKinds.some(
    (k) =>
      (locale === 'ar' ? k.labelAr : k.labelFr).toLowerCase() ===
      kindSearch.trim().toLowerCase(),
  );

  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium">
        {t('sheet.kindLabel')} <span className="text-destructive">*</span>
      </Label>
      <Popover open={kindOpen} onOpenChange={setKindOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={kindOpen}
            className="w-full justify-between h-9 text-xs font-normal"
            disabled={!canWrite}
          >
            <span className="truncate">
              {kind ? getAuthorisationKindLabel(kind, locale) : t('sheet.selectKind')}
            </span>
            <ChevronsUpDown className="ms-2 size-3.5 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[420px] p-2" align="start">
          <div className="space-y-2">
            <Input
              placeholder={t('sheet.searchOrTypeKind')}
              value={kindSearch}
              onChange={(e) => setKindSearch(e.target.value)}
              className="h-8 text-xs"
            />
            <div className="max-h-48 overflow-y-auto space-y-1 pe-1">
              {filteredKinds.map((k) => (
                <div
                  key={k.key}
                  onClick={() => {
                    onChangeKind(k.key);
                    setKindOpen(false);
                    setKindSearch('');
                  }}
                  className={cn(
                    'flex items-center justify-between px-2.5 py-1.5 rounded-sm text-xs cursor-pointer hover:bg-muted',
                    kind === k.key && 'bg-primary/10 text-primary font-medium',
                  )}
                >
                  <span>{locale === 'ar' ? k.labelAr : k.labelFr}</span>
                  {kind === k.key && <Check className="size-3.5 text-primary" />}
                </div>
              ))}
              {kindSearch.trim() && !hasExactMatch && (
                <div
                  onClick={() => {
                    onChangeKind(kindSearch.trim());
                    setKindOpen(false);
                    setKindSearch('');
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-sm text-xs cursor-pointer hover:bg-muted text-primary border-t"
                >
                  <Plus className="size-3" />
                  <span>
                    {t('sheet.useCustomKind', { name: kindSearch.trim() })}
                  </span>
                </div>
              )}
            </div>
          </div>
        </PopoverContent>
      </Popover>
      {errorMessage && (
        <p className="text-[11px] text-destructive">{errorMessage}</p>
      )}
    </div>
  );
}
