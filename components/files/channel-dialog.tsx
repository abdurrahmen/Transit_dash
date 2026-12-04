'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ActionResult } from '@/lib/errors';
import { cn } from '@/lib/utils';
import type { Database } from '@/types/database';

export type CustomsChannel = Database['public']['Enums']['customs_channel'];

interface ChannelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialChannel?: CustomsChannel | null;
  initialInspectionDate?: string | null;
  onSubmit: (
    channel: CustomsChannel,
    inspectionOn?: string | null
  ) => Promise<ActionResult>;
}

export function ChannelDialog({
  open,
  onOpenChange,
  initialChannel,
  initialInspectionDate,
  onSubmit,
}: ChannelDialogProps) {
  const t = useTranslations('files.channel');
  const tCommon = useTranslations('common');

  const [channel, setChannel] = React.useState<CustomsChannel>(initialChannel || 'green');
  const [inspectionOn, setInspectionOn] = React.useState(initialInspectionDate || '');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setChannel(initialChannel || 'green');
      setInspectionOn(initialInspectionDate || '');
      setError(null);
    } else {
      setError(null);
    }
    onOpenChange(newOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await onSubmit(
        channel,
        channel !== 'green' && inspectionOn ? inspectionOn : null
      );
      if (res.ok) {
        onOpenChange(false);
      } else {
        setError(res.error);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’enregistrement');
    } finally {
      setLoading(false);
    }
  };

  const channels: { key: CustomsChannel; colorClass: string }[] = [
    { key: 'green', colorClass: 'bg-success' },
    { key: 'orange', colorClass: 'bg-warning' },
    { key: 'red', colorClass: 'bg-destructive' },
  ];

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{t('dialogTitle')}</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t('dialogDescription')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-2.5 text-xs rounded bg-destructive-subtle text-destructive-subtle-foreground">
              {error}
            </div>
          )}

          {/* Three Radio Cards */}
          <div className="space-y-2.5">
            <Label>{t('selectChannelLabel')}</Label>
            <div className="grid grid-cols-1 gap-2.5">
              {channels.map(({ key, colorClass }) => {
                const isSelected = channel === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setChannel(key)}
                    className={cn(
                      'flex items-start gap-3 p-3 rounded-lg border text-start transition-all cursor-pointer',
                      isSelected
                        ? 'border-primary ring-2 ring-primary/20 bg-primary-subtle/30 font-medium'
                        : 'border-border hover:bg-muted/50'
                    )}
                  >
                    <span
                      className={cn(
                        'size-3 rounded-full mt-1 shrink-0',
                        colorClass
                      )}
                      aria-hidden="true"
                    />
                    <div className="space-y-0.5">
                      <div className="text-sm font-semibold text-foreground">
                        {t(key as Parameters<typeof t>[0])}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {t(`${key}Desc` as Parameters<typeof t>[0])}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Inspection Date for Orange and Red */}
          {channel !== 'green' && (
            <div className="space-y-2 pt-2 border-t">
              <Label htmlFor="inspection-date">{t('inspectionDateLabel')}</Label>
              <Input
                id="inspection-date"
                type="date"
                value={inspectionOn}
                onChange={(e) => setInspectionOn(e.target.value)}
                className="font-mono text-sm"
              />
              <p className="text-[11px] text-muted-foreground">
                {t('inspectionDateHint')}
              </p>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              {tCommon('cancel')}
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? tCommon('loading') : tCommon('save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
