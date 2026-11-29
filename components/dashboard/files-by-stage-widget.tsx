import * as React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { BarChart3 } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { STAGES } from '@/lib/domain/stages';
import { WidgetCard } from './widget-card';

export async function FilesByStageWidget() {
  const t = await getTranslations('dashboard.widgets.files_by_stage');
  const tStages = await getTranslations('files.stages');
  const supabase = await createClient();

  // Fetch counts of open files grouped by stage
  const { data: filesData } = await supabase
    .from('shipping_files')
    .select('stage')
    .eq('status', 'open');

  const countsByStage: Record<string, number> = {};
  for (const stage of STAGES) {
    countsByStage[stage] = 0;
  }

  for (const f of filesData || []) {
    if (f.stage in countsByStage) {
      countsByStage[f.stage]++;
    }
  }

  const maxCount = Math.max(1, ...Object.values(countsByStage));

  return (
    <WidgetCard
      title={t('title')}
      icon={<BarChart3 className="size-5 text-primary" />}
      className="md:col-span-2"
      viewAllHref="/files"
      viewAllLabel={t('viewAll')}
    >
      <div className="space-y-2.5">
        {/* Visually hidden table for screen readers */}
        <table className="sr-only">
          <caption>{t('a11yCaption')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('stageHeader')}</th>
              <th scope="col">{t('countHeader')}</th>
            </tr>
          </thead>
          <tbody>
            {STAGES.map((stg) => (
              <tr key={stg}>
                <td>{tStages(stg as Parameters<typeof tStages>[0])}</td>
                <td>{countsByStage[stg]}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Accessible horizontal bars, always LTR */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
          {STAGES.map((stg) => {
            const count = countsByStage[stg];
            const percentage = Math.round((count / maxCount) * 100);

            return (
              <Link
                key={stg}
                href={`/files?stage=${stg}`}
                className="group block rounded-md p-1.5 hover:bg-muted/50 transition-colors"
                title={`${tStages(stg as Parameters<typeof tStages>[0])}: ${count}`}
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-foreground group-hover:text-primary transition-colors truncate">
                    {tStages(stg as Parameters<typeof tStages>[0])}
                  </span>
                  <span className="font-mono text-muted-foreground font-semibold ms-2">
                    {count}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden" dir="ltr">
                  <div
                    className="h-full bg-primary/75 rounded-full transition-all group-hover:bg-primary"
                    style={{ width: `${Math.max(percentage > 0 ? 4 : 0, percentage)}%` }}
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </WidgetCard>
  );
}
