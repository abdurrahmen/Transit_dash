'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { ArrowLeft, Check, CircleDot } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge, type StatusVariant } from '@/components/ui/status-badge';
import { cn } from '@/lib/utils';
import { formatDateDz } from '@/lib/format';
import type { ShippingFileDetail } from './file-detail-types';

export type DeclarationStatus = 'not_started' | 'in_preparation' | 'ready_to_lodge' | 'lodged';

const DECLARATION_STEPS: DeclarationStatus[] = [
  'not_started',
  'in_preparation',
  'ready_to_lodge',
  'lodged',
];

const STATUS_VARIANT_MAP: Record<DeclarationStatus, StatusVariant> = {
  not_started: 'neutral',
  in_preparation: 'warning',
  ready_to_lodge: 'teal',
  lodged: 'success',
};

interface DeclarationProgressCardProps {
  file: ShippingFileDetail;
  declStatus: DeclarationStatus;
  isOpen: boolean;
  mayPrepare: boolean;
  canStartOrPrepare: boolean;
  maySeeLodge: boolean;
  canSign: boolean;
  canLodge: boolean;
  actionLoading: boolean;
  onStartDeclaration: () => void;
  onMarkReady: () => void;
  onOpenLodge: () => void;
}

export function DeclarationProgressCard({
  file,
  declStatus,
  isOpen,
  mayPrepare,
  canStartOrPrepare,
  maySeeLodge,
  canSign,
  canLodge,
  actionLoading,
  onStartDeclaration,
  onMarkReady,
  onOpenLodge,
}: DeclarationProgressCardProps) {
  const t = useTranslations('declaration');
  const lodgeDisabledReasonId = React.useId();
  const currentStepIdx = DECLARATION_STEPS.indexOf(declStatus);

  return (
    <Card>
      <CardHeader className="pb-3 flex flex-row items-center justify-between border-b">
        <div className="flex items-center gap-3">
          <CardTitle className="text-sm font-semibold">{t('title')}</CardTitle>
          <StatusBadge variant={STATUS_VARIANT_MAP[declStatus]} dot>
            {t(`statuses.${declStatus}`)}
          </StatusBadge>
        </div>
        {declStatus === 'lodged' && file.declaration_no && (
          <div className="font-mono text-xs font-semibold text-muted-foreground">
            {file.declaration_no}
          </div>
        )}
      </CardHeader>

      <CardContent className="pt-4 space-y-5">
        <nav aria-label={t('progressAria')} className="w-full overflow-x-auto py-2">
          <ol className="flex items-center min-w-[560px] justify-between relative gap-1 px-2">
            {DECLARATION_STEPS.map((step, idx) => {
              const isCompleted = idx < currentStepIdx;
              const isCurrent = idx === currentStepIdx;
              const isUpcoming = idx > currentStepIdx;

              return (
                <li
                  key={step}
                  className={cn(
                    'flex-1 flex flex-col items-center text-center relative group',
                    idx !== DECLARATION_STEPS.length - 1 &&
                      'after:content-[""] after:absolute after:top-3.5 after:start-1/2 after:w-full after:h-0.5 after:-z-10',
                    idx !== DECLARATION_STEPS.length - 1 &&
                      (isCompleted ? 'after:bg-primary' : 'after:bg-muted'),
                  )}
                >
                  <div
                    className={cn(
                      'size-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all relative select-none',
                      isCompleted && 'bg-primary text-primary-foreground shadow-xs',
                      isCurrent &&
                        'bg-background border-2 border-primary text-primary ring-4 ring-primary/10 shadow-sm font-bold',
                      isUpcoming && 'bg-muted text-muted-foreground border border-border',
                    )}
                  >
                    {isCompleted ? (
                      <Check className="size-3.5 stroke-[2.5]" />
                    ) : isCurrent ? (
                      <CircleDot className="size-3.5 stroke-[2.5]" />
                    ) : (
                      <span>{idx + 1}</span>
                    )}
                  </div>

                  <span
                    className={cn(
                      'mt-2 text-xs truncate max-w-[110px] leading-tight select-none',
                      isCurrent
                        ? 'font-bold text-foreground'
                        : isCompleted
                          ? 'font-medium text-foreground/80'
                          : 'text-muted-foreground',
                    )}
                  >
                    {t(`statuses.${step}`)}
                  </span>
                </li>
              );
            })}
          </ol>
        </nav>

        {declStatus === 'lodged' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-lg border bg-muted/20 text-xs">
            <div>
              <span className="text-muted-foreground block mb-0.5">{t('details.number')}</span>
              <span className="font-mono font-bold text-foreground text-sm">
                {file.declaration_no || '—'}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block mb-0.5">{t('details.lodgedOn')}</span>
              <span className="font-medium text-foreground">
                {file.declaration_lodged_on ? formatDateDz(file.declaration_lodged_on) : '—'}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block mb-0.5">{t('details.lodgedBy')}</span>
              <span className="font-medium text-foreground">{file.lodged_by_name || '—'}</span>
            </div>
          </div>
        )}

        {isOpen && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {declStatus === 'not_started' && (
              <div title={!mayPrepare ? t('tooltips.cannotPrepare') : undefined}>
                <Button
                  type="button"
                  disabled={actionLoading || !canStartOrPrepare}
                  onClick={onStartDeclaration}
                  className="font-medium"
                >
                  {actionLoading ? '...' : t('actions.start')}
                </Button>
              </div>
            )}

            {declStatus === 'in_preparation' && (
              <div title={!mayPrepare ? t('tooltips.cannotPrepare') : undefined}>
                <Button
                  type="button"
                  disabled={actionLoading || !canStartOrPrepare}
                  onClick={onMarkReady}
                  className="font-medium"
                >
                  {actionLoading ? '...' : t('actions.markReady')}
                </Button>
              </div>
            )}

            {declStatus === 'ready_to_lodge' && maySeeLodge && (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    disabled={actionLoading || !canLodge}
                    aria-describedby={!canSign ? lodgeDisabledReasonId : undefined}
                    onClick={onOpenLodge}
                    className="font-medium"
                  >
                    {t('actions.markLodged')}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    disabled={actionLoading || !canStartOrPrepare}
                    onClick={onStartDeclaration}
                    className="text-xs gap-1.5"
                  >
                    <ArrowLeft className="size-3.5" />
                    {actionLoading ? '...' : t('actions.backToPreparation')}
                  </Button>
                </div>
                {!canSign && (
                  <p id={lodgeDisabledReasonId} className="text-xs text-muted-foreground">
                    {t('tooltips.cannotSign')}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
