'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Clock, User } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { NextStepCard } from './next-step-card';
import { DeadlineChip } from './deadline-chip';
import { formatDate } from '@/lib/format';
import type { NextStepResult } from '@/lib/domain/next-step';
import type { Locale } from '@/lib/i18n/locale';
import type { DeadlineItem, ShippingFileDetail } from './file-detail-types';

interface FileDetailSidebarProps {
  file: ShippingFileDetail;
  deadlines: DeadlineItem[];
  step: NextStepResult | null;
  locale: Locale;
  onNavigateTab: (tab: string) => void;
  onOpenDialog: (
    dialog: 'change_stage' | 'delivery_order' | 'channel' | 'declaration_lodged' | 'close_file',
  ) => void;
}

export function FileDetailSidebar({
  file,
  deadlines,
  step,
  locale,
  onNavigateTab,
  onOpenDialog,
}: FileDetailSidebarProps) {
  const t = useTranslations('files.detail');
  const tStages = useTranslations('files.stages');
  const tCommon = useTranslations('common');

  return (
    <div className="xl:col-span-4 space-y-6">
      <NextStepCard step={step} onNavigateTab={onNavigateTab} onOpenDialog={onOpenDialog} />

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
            {t('summary.title')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{t('summary.client')}:</span>
            <Link
              href={`/clients/${file.client_id}`}
              className="font-medium text-foreground hover:underline truncate max-w-[150px]"
            >
              {file.client_name}
            </Link>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{t('summary.assignee')}:</span>
            <span className="font-medium text-foreground flex items-center gap-1.5">
              <User className="size-3 text-muted-foreground" />
              <span>{file.assignee_name || tCommon('unassigned')}</span>
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{t('summary.creator')}:</span>
            <span className="text-foreground">{file.creator_name || tCommon('system')}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{t('summary.createdOn')}:</span>
            <span className="font-mono text-foreground">
              {formatDate(file.created_at, 'short', locale)}
            </span>
          </div>

          <div className="flex items-center justify-between pt-2 border-t">
            <span className="text-muted-foreground">{t('summary.stage')}:</span>
            <Badge variant="outline" className="text-xs">
              {tStages(file.stage as Parameters<typeof tStages>[0])}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Clock className="size-3.5 text-primary" />
            <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
              {t('deadlines.title')} ({deadlines.length})
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {deadlines.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">{t('deadlines.noActiveDeadlines')}</p>
          ) : (
            deadlines.map((dl) => (
              <div
                key={`${dl.kind}-${dl.due_on}`}
                className="flex items-center justify-between p-2 rounded bg-muted/30 border text-xs"
              >
                <span className="text-foreground font-medium truncate me-2">
                  {t(`deadlineKinds.${dl.kind}`)}
                </span>
                <DeadlineChip
                  kind={dl.kind}
                  dueOn={dl.due_on}
                  daysLeft={dl.days_left}
                  severity={dl.severity}
                />
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
