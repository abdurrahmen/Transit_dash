'use client';

import { useTranslations } from 'next-intl';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface DeclarationReadinessCardProps {
  isOpen: boolean;
  badRequiredRule: boolean;
  badMissingWarning: boolean;
  hasDeliveryOrder: boolean;
  deliveryOrderNo: string | null;
  formattedBadFrom: string;
  verifiedCount: number;
  totalChecklist: number;
  allDocsVerified: boolean;
  canSign: boolean;
  onOpenDeliveryOrder: () => void;
  onNavigateDocuments: () => void;
}

export function DeclarationReadinessCard({
  isOpen,
  badRequiredRule,
  badMissingWarning,
  hasDeliveryOrder,
  deliveryOrderNo,
  formattedBadFrom,
  verifiedCount,
  totalChecklist,
  allDocsVerified,
  canSign,
  onOpenDeliveryOrder,
  onNavigateDocuments,
}: DeclarationReadinessCardProps) {
  const t = useTranslations('declaration');

  return (
    <Card>
      <CardHeader className="pb-3 border-b">
        <CardTitle className="text-sm font-semibold">{t('readiness.title')}</CardTitle>
      </CardHeader>

      <CardContent className="pt-4 space-y-4 text-xs">
        {badMissingWarning && (
          <div className="rounded-lg border border-warning/40 bg-warning-subtle/50 p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-warning-subtle-foreground font-medium">
              <AlertTriangle className="size-4 shrink-0 mt-0.5" />
              <span>{t('readiness.badMissingAlert', { date: formattedBadFrom })}</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0 text-xs h-7 border-warning/60 hover:bg-warning-subtle"
              onClick={onOpenDeliveryOrder}
            >
              {t('readiness.recordDeliveryOrder')}
            </Button>
          </div>
        )}

        <div className="divide-y rounded-lg border bg-card">
          {badRequiredRule && (
            <div className="p-3.5 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                {hasDeliveryOrder ? (
                  <CheckCircle2 className="size-4 text-success shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="size-4 text-destructive shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-medium text-foreground">
                    {hasDeliveryOrder
                      ? t('readiness.badRecorded', { number: deliveryOrderNo || '' })
                      : t('readiness.badMissing')}
                  </p>
                  <p className="text-muted-foreground mt-0.5">
                    {t('readiness.badRequiredFrom', { date: formattedBadFrom })}
                  </p>
                </div>
              </div>

              {!hasDeliveryOrder && isOpen && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-primary text-xs h-7 shrink-0 gap-1"
                  onClick={onOpenDeliveryOrder}
                >
                  <span>{t('readiness.recordDeliveryOrder')}</span>
                  <ExternalLink className="size-3" />
                </Button>
              )}
            </div>
          )}

          <div className="p-3.5 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              {allDocsVerified ? (
                <CheckCircle2 className="size-4 text-success shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="size-4 text-warning shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-medium text-foreground">
                  {t('readiness.docsRatio', { verified: verifiedCount, total: totalChecklist })}
                </p>
                <p className="text-muted-foreground mt-0.5">
                  {allDocsVerified ? t('readiness.docsAllVerified') : t('readiness.docsWarning')}
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-primary text-xs h-7 shrink-0 gap-1"
              onClick={onNavigateDocuments}
            >
              <span>{t('readiness.viewDocuments')}</span>
              <ExternalLink className="size-3" />
            </Button>
          </div>

          <div className="p-3.5 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              {canSign ? (
                <ShieldCheck className="size-4 text-success shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="size-4 text-warning shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-medium text-foreground">
                  {canSign ? t('readiness.canSignYes') : t('readiness.canSignNo')}
                </p>
                <p className="text-muted-foreground mt-0.5">
                  {canSign ? t('readiness.canSignYesHelp') : t('readiness.canSignNoHelp')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
