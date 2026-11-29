import * as React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { AlertTriangle, ShieldAlert, ArrowRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { STUCK_AFTER_DAYS } from '@/lib/domain/dashboard';
import { formatRelativeTime } from '@/lib/format';
import { WidgetCard } from './widget-card';

export async function AttentionFilesWidget() {
  const t = await getTranslations('dashboard.widgets.attention_files');
  const supabase = await createClient();

  const stuckCutoffDate = new Date();
  stuckCutoffDate.setDate(stuckCutoffDate.getDate() - STUCK_AFTER_DAYS);
  const cutoffIso = stuckCutoffDate.toISOString();

  // 1. Files without progress (> 7 days without update)
  const { data: stuckFilesData } = await supabase
    .from('shipping_files')
    .select(`
      id,
      number,
      updated_at,
      clients:client_id (name)
    `)
    .eq('status', 'open')
    .lt('updated_at', cutoffIso)
    .order('updated_at', { ascending: true })
    .limit(4);

  // 2. Red channel open files not released
  const { data: redChannelFilesData } = await supabase
    .from('shipping_files')
    .select(`
      id,
      number,
      inspection_on,
      clients:client_id (name)
    `)
    .eq('status', 'open')
    .eq('customs_channel', 'red')
    .is('released_on', null)
    .order('updated_at', { ascending: false })
    .limit(4);

  const stuckFiles = stuckFilesData || [];
  const redFiles = redChannelFilesData || [];
  const isEmpty = stuckFiles.length === 0 && redFiles.length === 0;

  return (
    <WidgetCard
      title={t('title')}
      icon={<AlertTriangle className="size-5 text-destructive" />}
      viewAllHref="/files?view=attention"
      viewAllLabel={t('viewAll')}
    >
      {isEmpty ? (
        <div className="py-6 text-center text-sm text-muted-foreground">
          {t('empty')}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Section: Red channel */}
          {redFiles.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-destructive flex items-center gap-1.5">
                  <ShieldAlert className="size-3.5" />
                  <span>{t('redChannelTitle')} ({redFiles.length})</span>
                </span>
                <Link
                  href="/files?channel=red"
                  className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1"
                >
                  <span>{t('seeList')}</span>
                  <ArrowRight className="size-3 rtl:-scale-x-100" />
                </Link>
              </div>
              <div className="divide-y divide-border/60">
                {redFiles.map((f) => (
                  <div key={f.id} className="py-1.5 flex items-center justify-between text-xs">
                    <Link href={`/files/${f.id}`} className="font-mono font-medium text-primary hover:underline">
                      {f.number}
                    </Link>
                    <span className="text-muted-foreground truncate max-w-[140px]">
                      {(f.clients as { name: string } | null)?.name || '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section: Stuck files */}
          {stuckFiles.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-border/60">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-warning flex items-center gap-1.5">
                  <AlertTriangle className="size-3.5" />
                  <span>{t('noProgressTitle', { days: STUCK_AFTER_DAYS })} ({stuckFiles.length})</span>
                </span>
                <Link
                  href="/files?sort=updated_at&dir=asc"
                  className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1"
                >
                  <span>{t('seeList')}</span>
                  <ArrowRight className="size-3 rtl:-scale-x-100" />
                </Link>
              </div>
              <div className="divide-y divide-border/60">
                {stuckFiles.map((f) => (
                  <div key={f.id} className="py-1.5 flex items-center justify-between text-xs">
                    <Link href={`/files/${f.id}`} className="font-mono font-medium text-primary hover:underline">
                      {f.number}
                    </Link>
                    <span className="text-muted-foreground text-[11px]">
                      {formatRelativeTime(f.updated_at, 'fr')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </WidgetCard>
  );
}
