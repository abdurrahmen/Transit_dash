'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { AlertCircle, Calculator, ExternalLink, MessageSquare } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { StageRail } from './stage-rail';
import { FileHeaderActions, type AssigneeOption } from './file-header-actions';
import { formatDate, todayDz } from '@/lib/format';
import type { ActionResult } from '@/lib/errors';
import type { Locale } from '@/lib/i18n/locale';
import type { ShippingFileDetail } from './file-detail-types';

interface FileDetailHeaderProps {
  file: ShippingFileDetail;
  isOpen: boolean;
  locale: Locale;
  canUpdate: boolean;
  canChangeStage: boolean;
  canAssign: boolean;
  canClose: boolean;
  canCancel: boolean;
  canReadAudit: boolean;
  assignees: AssigneeOption[];
  onOpenChangeStage: () => void;
  onOpenWhatsApp: () => void;
  onOpenCalculator: () => void;
  onOpenAlcesExport: () => void;
  onAssignSubmit: (assigneeId: string) => Promise<ActionResult>;
  onCloseSubmit: () => Promise<ActionResult>;
  onCancelSubmit: (reason: string) => Promise<ActionResult>;
}

export function FileDetailHeader({
  file,
  isOpen,
  locale,
  canUpdate,
  canChangeStage,
  canAssign,
  canClose,
  canCancel,
  canReadAudit,
  assignees,
  onOpenChangeStage,
  onOpenWhatsApp,
  onOpenCalculator,
  onOpenAlcesExport,
  onAssignSubmit,
  onCloseSubmit,
  onCancelSubmit,
}: FileDetailHeaderProps) {
  const t = useTranslations('files.detail');
  const tCommon = useTranslations('common');

  return (
    <>
      {!isOpen && (
        <Alert
          className={
            file.status === 'cancelled'
              ? 'border-destructive/30 bg-destructive-subtle/50 text-destructive-subtle-foreground'
              : 'border-primary/20 bg-muted text-foreground'
          }
        >
          <AlertCircle className="size-4 shrink-0" />
          <AlertDescription className="text-xs font-medium">
            {file.status === 'closed' && (
              <span>
                {t('closedBanner', {
                  date: file.closed_at ? formatDate(file.closed_at, 'short', locale) : '',
                })}
              </span>
            )}
            {file.status === 'cancelled' && (
              <span>
                {t('cancelledBanner', {
                  reason: file.cancel_reason || tCommon('noReason'),
                })}
              </span>
            )}
          </AlertDescription>
        </Alert>
      )}

      <div className="hidden print:block print-only-header">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold font-mono text-foreground">{file.number}</h1>
            <p className="text-sm text-foreground">{file.client_name}</p>
          </div>
          <div className="text-end text-xs text-muted-foreground">
            <div className="font-semibold">Transit DZ</div>
            <div>{formatDate(todayDz(), 'short', locale)}</div>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold font-mono tracking-tight text-foreground">
              {file.number}
            </h1>
            <StatusBadge
              variant={
                file.status === 'open'
                  ? 'success'
                  : file.status === 'closed'
                  ? 'neutral'
                  : 'destructive'
              }
            >
              {t(`status.${file.status}`)}
            </StatusBadge>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <Link
              href={`/clients/${file.client_id}`}
              className="font-medium text-foreground hover:underline inline-flex items-center gap-1"
            >
              <span>{file.client_name}</span>
              <ExternalLink className="size-3 opacity-50" />
            </Link>
            {file.client_reference && (
              <span className="font-mono text-xs">Ref: {file.client_reference}</span>
            )}
            {file.product_family_name && (
              <Badge variant="outline" className="text-xs">
                {file.product_family_name}
              </Badge>
            )}
          </div>

          <p className="text-xs text-foreground/90 max-w-2xl pt-1">
            {file.goods_description}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenCalculator}
            className="gap-1.5 h-8 border-border"
          >
            <Calculator className="size-4 text-primary" />
            <span className="hidden sm:inline">{t('customsCalculator')}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenWhatsApp}
            className="gap-1.5 h-8 text-success hover:text-success hover:bg-success-subtle border-border"
          >
            <MessageSquare className="size-4" />
            <span className="hidden sm:inline">{t('shareWhatsApp')}</span>
          </Button>

          <FileHeaderActions
            fileId={file.id}
            isOpen={isOpen}
            stage={file.stage}
            canUpdate={canUpdate}
            canChangeStage={canChangeStage}
            canAssign={canAssign}
            canClose={canClose}
            canCancel={canCancel}
            canReadAudit={canReadAudit}
            assignees={assignees}
            currentAssigneeId={file.assigned_to}
            onChangeStageClick={onOpenChangeStage}
            onShareWhatsAppClick={onOpenWhatsApp}
            onCalculatorClick={onOpenCalculator}
            onExportCustomsClick={onOpenAlcesExport}
            onAssignSubmit={onAssignSubmit}
            onCloseSubmit={onCloseSubmit}
            onCancelSubmit={onCancelSubmit}
          />
        </div>
      </div>

      <div className="bg-card border rounded-lg p-3 shadow-2xs">
        <StageRail
          currentStage={file.stage}
          channel={file.customs_channel}
          canChangeStage={isOpen && canChangeStage}
          onStageClick={onOpenChangeStage}
        />
      </div>
    </>
  );
}
