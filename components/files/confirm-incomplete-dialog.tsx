'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { ActionResult } from '@/lib/errors';
import { StatusBadge, type StatusVariant } from '@/components/ui/status-badge';
import { AlertCircle } from 'lucide-react';

export interface UnverifiedItem {
  document_type_id: string;
  document_type_name: string;
  status: 'missing' | 'pending' | 'rejected';
}

interface ConfirmIncompleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unverifiedItems: UnverifiedItem[];
  onConfirm: (reason: string) => Promise<ActionResult>;
}

export function ConfirmIncompleteDialog({
  open,
  onOpenChange,
  unverifiedItems,
  onConfirm,
}: ConfirmIncompleteDialogProps) {
  const t = useTranslations('declaration.incompleteDialog');
  const tDocs = useTranslations('documents.status');
  const tCommon = useTranslations('common');

  const [reason, setReason] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setReason('');
      setError(null);
    }
    onOpenChange(newOpen);
  };

  const statusVariantMap: Record<'missing' | 'pending' | 'rejected', StatusVariant> = {
    missing: 'destructive',
    rejected: 'destructive',
    pending: 'warning',
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanReason = reason.trim();
    if (cleanReason.length < 10) {
      setError(t('reasonMinLength'));
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await onConfirm(cleanReason);
      if (res.ok) {
        onOpenChange(false);
      } else {
        setError(res.error);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[720px]">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-warning-subtle text-warning-subtle-foreground">
              <AlertCircle className="size-5" />
            </div>
            <div>
              <DialogTitle>{t('title')}</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {t('description')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {error && (
            <div className="p-2.5 text-xs rounded bg-destructive-subtle text-destructive-subtle-foreground">
              {error}
            </div>
          )}

          <div className="rounded-lg border bg-card p-3 space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              {t('unverifiedListTitle', { count: unverifiedItems.length })}
            </p>
            <div className="divide-y max-h-48 overflow-y-auto">
              {unverifiedItems.map((item) => (
                <div
                  key={item.document_type_id}
                  className="flex items-center justify-between py-2 text-sm"
                >
                  <span className="font-medium text-foreground">
                    {item.document_type_name}
                  </span>
                  <StatusBadge variant={statusVariantMap[item.status]} dot>
                    {tDocs(item.status)}
                  </StatusBadge>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="incomplete-reason">
              {t('reasonLabel')} <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="incomplete-reason"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError(null);
              }}
              placeholder={t('reasonPlaceholder')}
              rows={3}
              required
              className="resize-none"
            />
            <p className="text-xs text-muted-foreground">
              {t('reasonHelp')}
            </p>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={() => onOpenChange(false)}
            >
              {tCommon('actions.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={loading || reason.trim().length < 10}
              className="bg-warning text-warning-foreground hover:bg-warning/90"
            >
              {loading ? '...' : t('confirmButton')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
