'use client';

import * as React from 'react';
import { useLocale } from 'next-intl';
import { Clock } from 'lucide-react';
import { StatusBadge, StatusVariant } from '@/components/ui/status-badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  DeadlineKind,
  DeadlineSeverity,
  formatDeadlineRelative,
  getDeadlineLabel,
  getDeadlineTooltip,
} from '@/lib/deadlines';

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
  const locale = useLocale() as 'fr' | 'ar';

  const variantMap: Record<DeadlineSeverity, StatusVariant> = {
    overdue: 'destructive',
    soon: 'warning',
    ok: 'neutral',
  };

  const relativeText = formatDeadlineRelative(daysLeft, locale);
  const kindLabel = getDeadlineLabel(kind, locale);
  const tooltipText = getDeadlineTooltip(kind, dueOn, daysLeft, locale);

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
