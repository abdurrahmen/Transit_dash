'use client';

import * as React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Clock } from 'lucide-react';
import { StatusBadge, StatusVariant } from '@/components/ui/status-badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { resolveLocale } from '@/lib/i18n/locale';
import { formatDate } from '@/lib/format';
import type { DeadlineKind, DeadlineSeverity } from '@/lib/deadlines';

interface DeadlineChipProps {
  kind: DeadlineKind;
  dueOn: string;
  daysLeft: number;
  severity: DeadlineSeverity;
  className?: string;
  showIcon?: boolean;
  showKindLabel?: boolean;
}

export function DeadlineChip({
  kind,
  dueOn,
  daysLeft,
  severity,
  className,
  showIcon = true,
  showKindLabel = false,
}: DeadlineChipProps) {
  const locale = resolveLocale(useLocale());
  const t = useTranslations('deadline');

  const variantMap: Record<DeadlineSeverity, StatusVariant> = {
    overdue: 'destructive',
    soon: 'warning',
    ok: 'neutral',
  };

  let relativeText: string;
  if (daysLeft === 0) {
    relativeText = t('today');
  } else if (daysLeft === 1) {
    relativeText = t('tomorrow');
  } else if (daysLeft === -1) {
    relativeText = t('yesterday');
  } else if (daysLeft > 1) {
    relativeText = t('inDays', { count: daysLeft });
  } else {
    relativeText = t('lateDays', { count: Math.abs(daysLeft) });
  }

  const kindLabel = t(kind);
  const tooltipText = t('tooltip', {
    label: kindLabel,
    date: formatDate(dueOn, 'short', locale),
    relative: relativeText,
  });

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex cursor-default">
            <StatusBadge
              variant={variantMap[severity]}
              className={className}
              dot={severity === 'overdue'}
            >
              {showIcon && <Clock className="size-3 shrink-0 opacity-75" />}
              {showKindLabel && (
                <span className="font-semibold text-foreground/80 me-1">
                  {kindLabel}:
                </span>
              )}
              <span>{relativeText}</span>
            </StatusBadge>
          </span>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs">
          {tooltipText}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
