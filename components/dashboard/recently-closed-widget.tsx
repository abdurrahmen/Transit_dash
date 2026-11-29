import * as React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { CheckCircle2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { formatDate } from '@/lib/format';
import { WidgetCard } from './widget-card';

export async function RecentlyClosedWidget() {
  const t = await getTranslations('dashboard.widgets.recently_closed');
  const supabase = await createClient();

  const { data: closedFilesData } = await supabase
    .from('shipping_files')
    .select(`
      id,
      number,
      closed_at,
      clients:client_id (name)
    `)
    .eq('status', 'closed')
    .order('closed_at', { ascending: false })
    .limit(8);

  const closedFiles = closedFilesData || [];

  return (
    <WidgetCard
      title={t('title')}
      icon={<CheckCircle2 className="size-5 text-success" />}
      viewAllHref="/files?view=closed"
      viewAllLabel={t('viewAll')}
    >
      {closedFiles.length === 0 ? (
        <div className="py-6 text-center text-sm text-muted-foreground">
          {t('empty')}
        </div>
      ) : (
        <div className="divide-y divide-border/60">
          {closedFiles.map((f) => (
            <div
              key={f.id}
              className="py-2 first:pt-0 last:pb-0 flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Link
                  href={`/files/${f.id}`}
                  className="font-mono font-medium text-primary hover:underline"
                >
                  {f.number}
                </Link>
                <span className="text-muted-foreground truncate max-w-[130px]">
                  {(f.clients as { name: string } | null)?.name || '—'}
                </span>
              </div>
              <span className="text-muted-foreground text-[11px] shrink-0">
                {f.closed_at ? formatDate(f.closed_at, 'short', 'fr') : '—'}
              </span>
            </div>
          ))}
        </div>
      )}
    </WidgetCard>
  );
}
