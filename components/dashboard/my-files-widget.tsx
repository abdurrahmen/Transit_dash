import * as React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Folder, FolderPlus, ArrowRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getContext, can } from '@/lib/auth/context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DeadlineChip } from '@/components/files/deadline-chip';
import { nextStep, FileNextStepData, NextStepContext } from '@/lib/domain/next-step';
import { todayDz, daysBetween } from '@/lib/format';
import { WidgetCard } from './widget-card';

const stageColorMap: Record<string, string> = {
  pre_domiciliation: 'bg-muted text-muted-foreground',
  shipment: 'bg-info-subtle text-info-subtle-foreground',
  delivery_order: 'bg-primary-subtle text-primary-subtle-foreground',
  declaration: 'bg-primary-subtle text-primary-subtle-foreground',
  inspection: 'bg-warning-subtle text-warning-subtle-foreground',
  duties_liquidation: 'bg-warning-subtle text-warning-subtle-foreground',
  customs_clearance: 'bg-success-subtle text-success-subtle-foreground',
  port_exit: 'bg-success-subtle text-success-subtle-foreground',
  delivery_invoicing: 'bg-success-subtle text-success-subtle-foreground',
};

export async function MyFilesWidget() {
  const context = await getContext();
  const t = await getTranslations('dashboard.widgets.my_files');
  const tStages = await getTranslations('files.stages');
  const tNextStep = await getTranslations('files.nextStep');
  const canCreate = can(context, 'files.create');
  const userId = context?.user?.id;

  const supabase = await createClient();

  // 1. Check total files in firm for first-use empty state
  const { count: totalFirmFiles } = await supabase
    .from('shipping_files')
    .select('id', { count: 'exact', head: true });

  const isFirmEmpty = totalFirmFiles === 0;

  // 2. Fetch up to 8 open files assigned to user
  const { data: myFilesData } = await supabase
    .from('shipping_files')
    .select(`
      id,
      number,
      client_id,
      status,
      stage,
      goods_description,
      declaration_status,
      customs_channel,
      delivery_order_no,
      arrived_on,
      duties_settled_on,
      released_on,
      removed_on,
      delivered_on,
      clients:client_id (name)
    `)
    .eq('assigned_to', userId || '')
    .eq('status', 'open')
    .order('updated_at', { ascending: false })
    .limit(8);

  const myFiles = myFilesData || [];
  const fileIds = myFiles.map((f) => f.id);

  // Fetch nearest deadlines for these files
  const { data: deadlinesData } = fileIds.length > 0
    ? await supabase
        .from('file_deadlines')
        .select('file_id, kind, due_on, days_left, severity')
        .in('file_id', fileIds)
    : { data: [] };

  type DeadlineRow = NonNullable<typeof deadlinesData>[number];
  const deadlinesByFile = new Map<string, DeadlineRow>();
  for (const d of (deadlinesData || []) as DeadlineRow[]) {
    if (!deadlinesByFile.has(d.file_id)) {
      deadlinesByFile.set(d.file_id, d);
    }
  }

  const today = todayDz();

  return (
    <WidgetCard
      title={t('title')}
      icon={<Folder className="size-5 text-primary" />}
      className="md:col-span-2"
      viewAllHref="/files?view=mine"
      viewAllLabel={t('viewAll')}
    >
      {isFirmEmpty ? (
        <div className="py-8 text-center space-y-3">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <FolderPlus className="size-6" />
          </div>
          <p className="text-sm font-medium text-foreground">{t('firstUseTitle')}</p>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">{t('firstUseDesc')}</p>
          {canCreate && (
            <Button asChild size="sm" className="mt-2">
              <Link href="/files/new" className="gap-1.5">
                <FolderPlus className="size-4" />
                <span>{t('createFirstFile')}</span>
              </Link>
            </Button>
          )}
        </div>
      ) : myFiles.length === 0 ? (
        <div className="py-6 text-center text-sm text-muted-foreground">
          {t('noAssignedFiles')}
        </div>
      ) : (
        <div className="divide-y divide-border/60">
          {myFiles.map((f) => {
            const clientName = (f.clients as { name: string } | null)?.name || 'Client';
            const step = nextStep(
              f as unknown as FileNextStepData,
              [],
              (context || {}) as unknown as NextStepContext
            );
            const dl = deadlinesByFile.get(f.id);

            return (
              <div
                key={f.id}
                className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      href={`/files/${f.id}`}
                      className="font-mono text-sm font-semibold text-primary hover:underline"
                    >
                      {f.number}
                    </Link>
                    <span className="text-xs text-muted-foreground truncate max-w-[150px]">
                      {clientName}
                    </span>
                    <Badge
                      variant="secondary"
                      className={`text-[10px] py-0 px-1.5 ${stageColorMap[f.stage] || ''}`}
                    >
                      {tStages(f.stage as Parameters<typeof tStages>[0])}
                    </Badge>
                  </div>
                  {step && (
                    <p className="text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">{t('nextStep')}:</span>{' '}
                      {tNextStep(`${step.key}.title` as Parameters<typeof tNextStep>[0])}
                    </p>
                  )}
                </div>

                <div className="shrink-0 flex items-center gap-2">
                  {dl && (
                    <DeadlineChip
                      kind={dl.kind}
                      dueOn={dl.due_on}
                      daysLeft={daysBetween(today, dl.due_on)}
                      severity={dl.severity}
                    />
                  )}
                  <Button asChild variant="ghost" size="sm" className="h-7 px-2">
                    <Link href={`/files/${f.id}`}>
                      <ArrowRight className="size-3.5 rtl:-scale-x-100" />
                    </Link>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </WidgetCard>
  );
}
