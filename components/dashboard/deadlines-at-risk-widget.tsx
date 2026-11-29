import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Clock } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { DeadlineChip } from '@/components/files/deadline-chip';
import { getDeadlineLabel } from '@/lib/deadlines';
import { todayDz, daysBetween } from '@/lib/format';
import { WidgetCard } from './widget-card';

export async function DeadlinesAtRiskWidget() {
  const t = await getTranslations('dashboard.widgets.deadlines_at_risk');
  const supabase = await createClient();

  // Fetch up to 8 deadlines at risk (overdue or soon) with file & client info
  const { data: deadlinesData } = await supabase
    .from('file_deadlines')
    .select(`
      file_id,
      kind,
      due_on,
      days_left,
      severity,
      shipping_files:file_id (
        number,
        client_id,
        clients:client_id (name)
      )
    `)
    .in('severity', ['overdue', 'soon'])
    .order('due_on', { ascending: true })
    .limit(8);

  const deadlines = deadlinesData || [];
  const today = todayDz();

  return (
    <WidgetCard
      title={t('title')}
      icon={<Clock className="size-5 text-warning" />}
      viewAllHref="/files?view=attention"
      viewAllLabel={t('viewAll')}
    >
      {deadlines.length === 0 ? (
        <div className="py-6 text-center text-sm text-muted-foreground">
          {t('empty')}
        </div>
      ) : (
        <div className="divide-y divide-border/60">
          {deadlines.map((dl, idx) => {
            const fileInfo = dl.shipping_files as unknown as {
              number: string;
              clients: { name: string } | null;
            } | null;
            const fileNumber = fileInfo?.number || '—';
            const clientName = fileInfo?.clients?.name || '';
            const daysLeft = daysBetween(today, dl.due_on);

            return (
              <div
                key={`${dl.file_id}-${dl.kind}-${idx}`}
                className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/files/${dl.file_id}`}
                      className="font-mono text-xs font-semibold text-primary hover:underline"
                    >
                      {fileNumber}
                    </Link>
                    {clientName && (
                      <span className="text-xs text-muted-foreground truncate max-w-[120px]">
                        {clientName}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {getDeadlineLabel(dl.kind, 'fr')}
                  </p>
                </div>

                <div className="shrink-0">
                  <DeadlineChip
                    kind={dl.kind}
                    dueOn={dl.due_on}
                    daysLeft={daysLeft}
                    severity={dl.severity}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </WidgetCard>
  );
}
