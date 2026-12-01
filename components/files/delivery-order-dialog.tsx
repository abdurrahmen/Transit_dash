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
import { todayDz } from '@/lib/format';

interface DeliveryOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fileId: string;
  initialNumber?: string | null;
  initialDate?: string | null;
  onSubmit: (number: string, receivedOn: string) => Promise<ActionResult>;
}

export function DeliveryOrderDialog({
  open,
  onOpenChange,
  initialNumber,
  initialDate,
  onSubmit,
}: DeliveryOrderDialogProps) {
  const t = useTranslations('files.deliveryOrder');
  const tCommon = useTranslations('common');

  const [number, setNumber] = React.useState(initialNumber || '');
  const [receivedOn, setReceivedOn] = React.useState(initialDate || todayDz());
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setNumber(initialNumber || '');
      setReceivedOn(initialDate || todayDz());
      setError(null);
    } else {
      setError(null);
    }
    onOpenChange(newOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!number.trim() || !receivedOn) return;

    setLoading(true);
    setError(null);
    try {
      const res = await onSubmit(number.trim(), receivedOn);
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

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{t('dialogTitle')}</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t('dialogDescription')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-2.5 text-xs rounded bg-destructive-subtle text-destructive-subtle-foreground">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="bad-number">{t('numberLabel')}</Label>
            <Input
              id="bad-number"
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              required
              placeholder={t('numberPlaceholder')}
              className="font-mono text-sm"
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="bad-date">{t('receivedOnLabel')}</Label>
            <Input
              id="bad-date"
              type="date"
              value={receivedOn}
              onChange={(e) => setReceivedOn(e.target.value)}
              required
              className="font-mono text-sm"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              {tCommon('cancel')}
            </Button>
            <Button type="submit" disabled={loading || !number.trim() || !receivedOn}>
              {loading ? tCommon('loading') : tCommon('save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
