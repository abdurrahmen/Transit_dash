'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Check, CircleDot } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Database } from '@/types/database';

export type StageKey = Database['public']['Enums']['stage_key'];
export type CustomsChannel = Database['public']['Enums']['customs_channel'];

export const ALL_STAGES: StageKey[] = [
  'pre_domiciliation',
  'shipment',
  'arrival',
  'delivery_order',
  'declaration',
  'inspection',
  'duties',
  'release',
  'delivery_invoicing',
];

interface StageRailProps {
  currentStage: StageKey;
  channel?: CustomsChannel | null;
  onStageClick?: (stage: StageKey) => void;
  canChangeStage?: boolean;
}

export function StageRail({
  currentStage,
  channel,
  onStageClick,
  canChangeStage = false,
}: StageRailProps) {
  const t = useTranslations('files.stages');
  const tA11y = useTranslations('a11y');

  const currentIndex = ALL_STAGES.indexOf(currentStage);

  return (
    <nav aria-label={tA11y('fileProgress')} className="w-full overflow-x-auto py-2">
      <ol className="flex items-center min-w-[760px] justify-between relative gap-1 px-2">
        {ALL_STAGES.map((stage, idx) => {
          const isCompleted = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          const isUpcoming = idx > currentIndex;

          const stageLabel = t(stage as Parameters<typeof t>[0]);
          const stageFull = stageLabel;

          return (
            <li
              key={stage}
              className={cn(
                'flex-1 flex flex-col items-center text-center relative group',
                idx !== ALL_STAGES.length - 1 &&
                  'after:content-[""] after:absolute after:top-3.5 after:start-1/2 after:w-full after:h-0.5 after:-z-10',
                idx !== ALL_STAGES.length - 1 &&
                  (isCompleted
                    ? 'after:bg-primary'
                    : 'after:bg-muted')
              )}
            >
              <button
                type="button"
                onClick={() => canChangeStage && onStageClick?.(stage)}
                disabled={!canChangeStage}
                title={stageFull}
                className={cn(
                  'size-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all relative',
                  isCompleted &&
                    'bg-primary text-primary-foreground shadow-xs',
                  isCurrent &&
                    'bg-background border-2 border-primary text-primary ring-4 ring-primary/10 shadow-sm font-bold',
                  isUpcoming &&
                    'bg-muted text-muted-foreground border border-border',
                  canChangeStage && 'hover:scale-110 cursor-pointer',
                  !canChangeStage && 'cursor-default'
                )}
              >
                {isCompleted ? (
                  <Check className="size-3.5 stroke-[2.5]" />
                ) : isCurrent ? (
                  <CircleDot className="size-3.5 stroke-[2.5]" />
                ) : (
                  <span>{idx + 1}</span>
                )}
              </button>

              <span
                className={cn(
                  'mt-2 text-xs truncate max-w-[85px] leading-tight select-none',
                  isCurrent
                    ? 'font-bold text-foreground'
                    : isCompleted
                    ? 'font-medium text-foreground/80'
                    : 'text-muted-foreground'
                )}
              >
                {stageLabel}
              </span>

              {/* Customs channel indicator dot on inspection stage or current if channel set */}
              {stage === 'inspection' && channel && (
                <div
                  className="mt-1 flex items-center gap-1"
                  title={`Circuit ${channel}`}
                >
                  <span
                    className={cn(
                      'size-2 rounded-full',
                      channel === 'green' && 'bg-success',
                      channel === 'orange' && 'bg-warning',
                      channel === 'red' && 'bg-destructive'
                    )}
                  />
                  <span className="text-[10px] font-medium capitalize text-muted-foreground">
                    {channel}
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
