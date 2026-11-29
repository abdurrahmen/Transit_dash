'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import {
  FilePlus,
  GitCommit,
  MessageSquare,
  FileCheck,
  Truck,
  Eye,
} from 'lucide-react';
import { formatDateTime } from '@/lib/format';
import type { StageKey } from './stage-rail';

export interface TimelineEvent {
  id: string;
  type: 'created' | 'stage_change' | 'note' | 'delivery_order' | 'declaration_lodged' | 'channel';
  timestamp: string;
  actor_name?: string | null;
  from_stage?: StageKey | null;
  to_stage?: StageKey | null;
  note?: string | null;
  body?: string | null;
  number?: string | null;
  date?: string | null;
  channel?: string | null;
}

interface TimelineFeedProps {
  events: TimelineEvent[];
}

export function TimelineFeed({ events }: TimelineFeedProps) {
  const t = useTranslations('files.timeline');
  const tStages = useTranslations('files.stages');
  const locale = useLocale() as 'fr' | 'ar';

  if (events.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        {t('noEvents')}
      </div>
    );
  }

  // Sort newest first
  const sorted = [...events].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return (
    <div className="relative ps-6 border-s border-border space-y-6">
      {sorted.map((ev) => {
        return (
          <div key={ev.id} className="relative group">
            {/* Dot / Icon on timeline track */}
            <div className="absolute -start-[31px] top-0 size-6 rounded-full bg-background border flex items-center justify-center text-primary shadow-xs">
              {ev.type === 'created' && <FilePlus className="size-3" />}
              {ev.type === 'stage_change' && <GitCommit className="size-3" />}
              {ev.type === 'note' && <MessageSquare className="size-3" />}
              {ev.type === 'delivery_order' && <Truck className="size-3" />}
              {ev.type === 'declaration_lodged' && <FileCheck className="size-3" />}
              {ev.type === 'channel' && <Eye className="size-3" />}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-foreground">
                  {ev.actor_name || 'Système'}
                </span>
                <span className="text-muted-foreground">•</span>
                <span className="text-muted-foreground font-mono">
                  {formatDateTime(ev.timestamp, locale)}
                </span>
              </div>

              {/* Event specific body */}
              {ev.type === 'created' && (
                <p className="text-xs text-foreground">
                  {t('fileCreated')}
                </p>
              )}

              {ev.type === 'stage_change' && (
                <div className="text-xs space-y-0.5">
                  <p className="text-foreground">
                    {t('stageChangedTo')}{' '}
                    <span className="font-semibold">
                      {ev.to_stage ? tStages(ev.to_stage as Parameters<typeof tStages>[0]) : '—'}
                    </span>
                    {ev.from_stage && (
                      <span className="text-muted-foreground ms-1">
                        ({t('from')} {tStages(ev.from_stage as Parameters<typeof tStages>[0])})
                      </span>
                    )}
                  </p>
                  {ev.note && (
                    <p className="text-xs italic text-muted-foreground bg-muted/40 p-2 rounded">
                      &ldquo;{ev.note}&rdquo;
                    </p>
                  )}
                </div>
              )}

              {ev.type === 'note' && (
                <div className="text-xs bg-muted/30 p-2.5 rounded-md border text-foreground whitespace-pre-wrap">
                  {ev.body}
                </div>
              )}

              {ev.type === 'delivery_order' && (
                <p className="text-xs text-foreground">
                  {t('deliveryOrderReceived')}:{' '}
                  <span className="font-mono font-semibold">{ev.number}</span>
                </p>
              )}

              {ev.type === 'declaration_lodged' && (
                <p className="text-xs text-foreground">
                  {t('declarationLodged')}:{' '}
                  <span className="font-mono font-semibold">{ev.number}</span>
                </p>
              )}

              {ev.type === 'channel' && (
                <p className="text-xs text-foreground">
                  {t('channelRecorded')}:{' '}
                  <span className="font-semibold capitalize">{ev.channel}</span>
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
