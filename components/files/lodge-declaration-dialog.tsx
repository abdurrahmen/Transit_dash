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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ActionResult } from '@/lib/errors';
import { todayDz, formatDateDz } from '@/lib/format';
import { isBadRequired } from '@/lib/domain/rules';
import { AlertCircle, FileText } from 'lucide-react';
import { toast } from 'sonner';

interface LodgeDeclarationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deliveryOrderNo?: string | null;
  deliveryOrderReceivedOn?: string | null;
  badRequiredRule: boolean;
  badRequiredFrom: string | null;
  onOpenDeliveryOrder: () => void;
  onSubmit: (
    declarationNo: string,
    lodgedOn: string
  ) => Promise<ActionResult>;
}

export function LodgeDeclarationDialog({
  open,
  onOpenChange,
  deliveryOrderNo,
  deliveryOrderReceivedOn,
  badRequiredRule,
  badRequiredFrom,
  onOpenDeliveryOrder,
  onSubmit,
}: LodgeDeclarationDialogProps) {
  const t = useTranslations('declaration.lodgeDialog');
  const tCommon = useTranslations('common');

  const [declarationNo, setDeclarationNo] = React.useState('');
  const [lodgedOn, setLodgedOn] = React.useState(todayDz());
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const hasDeliveryOrder = !!(deliveryOrderNo?.trim() && deliveryOrderReceivedOn);
  const badRequired = isBadRequired(badRequiredRule, badRequiredFrom, lodgedOn);
  const badMissing = badRequired && !hasDeliveryOrder;

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setDeclarationNo('');
      setLodgedOn(todayDz());
      setError(null);
    }
    onOpenChange(newOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNo = declarationNo.trim();
    if (cleanNo.length < 3 || cleanNo.length > 30) {
      setError(t('errors.declarationNoBounds'));
      return;
    }
    if (!lodgedOn || lodgedOn > todayDz()) {
      setError(t('errors.lodgedOnFuture'));
      return;
    }
    if (badMissing) {
      setError(t('errors.badRequiredInline'));
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await onSubmit(cleanNo, lodgedOn);
      if (res.ok) {
        toast.success(t('successToast'));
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

  const formattedBadDate = badRequiredFrom ? formatDateDz(badRequiredFrom) : '';

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary">
              <FileText className="size-5" />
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

          {badMissing && (
            <div className="rounded-lg border border-warning/40 bg-warning-subtle/50 p-3 text-xs space-y-2">
              <div className="flex items-start gap-2 text-warning-subtle-foreground font-medium">
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <span>
                  {t('badRequiredAlert', { date: formattedBadDate })}
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full text-xs h-7 border-warning/50 hover:bg-warning-subtle"
                onClick={() => {
                  onOpenChange(false);
                  onOpenDeliveryOrder();
                }}
              >
                {t('recordDeliveryOrder')}
              </Button>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="declaration-no">
              {t('declarationNoLabel')} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="declaration-no"
              value={declarationNo}
              onChange={(e) => {
                setDeclarationNo(e.target.value);
                if (error) setError(null);
              }}
              required
              placeholder={t('declarationNoPlaceholder')}
              className="font-mono text-sm"
              autoFocus
            />
            <p className="text-xs text-muted-foreground">
              {t('declarationNoHelp')}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="lodged-on">
              {t('lodgedOnLabel')} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="lodged-on"
              type="date"
              value={lodgedOn}
              max={todayDz()}
              onChange={(e) => {
                setLodgedOn(e.target.value);
                if (error) setError(null);
              }}
              required
              className="text-sm"
            />
            {badMissing && (
              <p className="text-xs text-destructive font-medium">
                {t('errors.badRequiredInline')}
              </p>
            )}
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
              disabled={loading || !declarationNo.trim() || badMissing}
            >
              {loading ? '...' : t('submitButton')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
