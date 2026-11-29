import * as React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { FileText, ArrowRight, Clock, AlertTriangle } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getContext } from '@/lib/auth/context';
import { WidgetCard } from './widget-card';

export async function MyDeclarationsWidget() {
  const t = await getTranslations('dashboard.widgets.my_declarations');
  const context = await getContext();
  const userId = context?.user?.id;
  const canSign = Boolean(context?.can_sign);

  const supabase = await createClient();

  // Query user's open files declaration status
  let inPrepCount = 0;
  let readyCount = 0;
  let lodgedNoChannelCount = 0;

  if (userId) {
    const { data: files } = await supabase
      .from('shipping_files')
      .select('declaration_status, customs_channel')
      .eq('assigned_to', userId)
      .eq('status', 'open');

    if (files) {
      for (const f of files) {
        if (f.declaration_status === 'in_preparation') {
          inPrepCount++;
        } else if (f.declaration_status === 'ready_to_lodge') {
          readyCount++;
        } else if (f.declaration_status === 'lodged' && !f.customs_channel) {
          lodgedNoChannelCount++;
        }
      }
    }
  }

  const total = inPrepCount + readyCount + lodgedNoChannelCount;

  return (
    <WidgetCard
      title={t('title')}
      icon={<FileText className="size-5 text-primary" />}
      viewAllHref="/files?assignee=me"
      viewAllLabel={t('viewAll')}
    >
      {total === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">{t('empty')}</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* 1. In Preparation */}
          <Link
            href="/files?assignee=me&declaration=in_preparation"
            className="flex flex-col p-3 rounded-lg border border-border/60 hover:border-primary/50 hover:bg-muted/40 transition-colors group"
          >
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
              <span>{t('inPreparation')}</span>
              <Clock className="size-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">{inPrepCount}</div>
          </Link>

          {/* 2. Ready to lodge */}
          <Link
            href="/files?assignee=me&declaration=ready_to_lodge"
            className="flex flex-col p-3 rounded-lg border border-border/60 hover:border-primary/50 hover:bg-muted/40 transition-colors group"
          >
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
              <span>{t('readyToLodge')}</span>
              {!canSign && readyCount > 0 ? (
                <AlertTriangle className="size-3.5 text-warning" />
              ) : (
                <ArrowRight className="size-3.5 text-muted-foreground group-hover:text-primary transition-colors rtl:-scale-x-100" />
              )}
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">{readyCount}</div>
            {!canSign && readyCount > 0 && (
              <span className="text-[10px] text-warning font-medium mt-1 leading-tight">
                {t('waitingForDelegate')}
              </span>
            )}
          </Link>

          {/* 3. Lodged without channel */}
          <Link
            href="/files?assignee=me&declaration=lodged&channel=none"
            className="flex flex-col p-3 rounded-lg border border-border/60 hover:border-primary/50 hover:bg-muted/40 transition-colors group"
          >
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
              <span>{t('lodgedNoChannel')}</span>
              <ArrowRight className="size-3.5 text-muted-foreground group-hover:text-primary transition-colors rtl:-scale-x-100" />
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">{lodgedNoChannelCount}</div>
          </Link>
        </div>
      )}
    </WidgetCard>
  );
}
