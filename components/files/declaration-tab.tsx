'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { StatusBadge, type StatusVariant } from '@/components/ui/status-badge';
import {
  Check,
  CircleDot,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  AlertCircle,
  ShieldCheck,
  ShieldAlert,
  ArrowLeft,
  ExternalLink,
  ScrollText,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { todayDz, formatDateDz } from '@/lib/format';
import { isBadRequired } from '@/lib/domain/rules';
import {
  startDeclarationAction,
  markReadyToLodgeAction,
  markDeclarationLodgedAction,
  updateDeclarationNotesAction,
} from '@/app/(app)/files/actions';
import { ConfirmIncompleteDialog } from './confirm-incomplete-dialog';
import { LodgeDeclarationDialog } from './lodge-declaration-dialog';
import type { ShippingFileDetail } from './file-detail-view';
import type { ChecklistRowItem } from '@/components/documents/document-list';
import { toast } from 'sonner';

export type DeclarationStatus = 'not_started' | 'in_preparation' | 'ready_to_lodge' | 'lodged';

const DECLARATION_STEPS: DeclarationStatus[] = [
  'not_started',
  'in_preparation',
  'ready_to_lodge',
  'lodged',
];

interface DeclarationTabProps {
  file: ShippingFileDetail;
  checklist: ChecklistRowItem[];
  canSign: boolean;
  canPrepareDeclarations: boolean;
  canSignDeclarations: boolean;
  canUpdate: boolean;
  canChangeStage: boolean;
  badRequiredRule: boolean;
  badRequiredFrom: string | null;
  undeclaredMayPrepare: boolean;
  onNavigateTab: (tab: string) => void;
  onOpenDeliveryOrder: () => void;
  onOpenChannelDialog: () => void;
  onOpenAlcesExport?: () => void;
}

export function DeclarationTab({
  file,
  checklist,
  canSign,
  canPrepareDeclarations,
  canSignDeclarations,
  canUpdate,
  canChangeStage,
  badRequiredRule,
  badRequiredFrom,
  undeclaredMayPrepare,
  onNavigateTab,
  onOpenDeliveryOrder,
  onOpenChannelDialog,
  onOpenAlcesExport,
}: DeclarationTabProps) {
  const t = useTranslations('declaration');
  const tCommon = useTranslations('common');
  const tExport = useTranslations('customsExport');

  const isOpen = file.status === 'open';
  const declStatus = file.declaration_status as DeclarationStatus;
  const currentStepIdx = DECLARATION_STEPS.indexOf(declStatus);

  // Dialog states
  const [incompleteOpen, setIncompleteOpen] = React.useState(false);
  const [lodgeOpen, setLodgeOpen] = React.useState(false);
  const [actionLoading, setActionLoading] = React.useState(false);

  // Document checklist metrics
  const unverifiedItems = React.useMemo(() => {
    return checklist
      .filter(
        (item): item is typeof item & { status: 'missing' | 'pending' | 'rejected' } =>
          item.status !== 'verified'
      )
      .map((item) => ({
        document_type_id: item.document_type_id,
        document_type_name: item.document_type_name,
        status: item.status,
      }));
  }, [checklist]);

  const verifiedCount = checklist.filter((item) => item.status === 'verified').length;
  const totalChecklist = checklist.length;
  const allDocsVerified = totalChecklist > 0 && verifiedCount === totalChecklist;

  // Delivery order check
  const hasDeliveryOrder = !!(
    file.delivery_order_no?.trim() && file.delivery_order_received_on
  );
  const badAppliesToday = isBadRequired(badRequiredRule, badRequiredFrom, todayDz());
  const badMissingWarning =
    badRequiredRule && badAppliesToday && !hasDeliveryOrder && declStatus !== 'lodged';

  // Permission conditions
  const mayPrepare = undeclaredMayPrepare || canSign;
  const canStartOrPrepare = canPrepareDeclarations && mayPrepare && isOpen;
  const maySeeLodge = (canPrepareDeclarations || canSignDeclarations) && isOpen;
  const canLodge = canSign && isOpen;

  // Step 1: Start declaration
  const handleStartDeclaration = async () => {
    if (!canStartOrPrepare) return;
    setActionLoading(true);
    try {
      const res = await startDeclarationAction(file.id);
      if (!res.success && res.error) {
        toast.error(res.error);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : tCommon('error'));
    } finally {
      setActionLoading(false);
    }
  };

  // Step 2: Mark ready to lodge
  const handleMarkReady = async () => {
    if (!canStartOrPrepare) return;
    setActionLoading(true);
    try {
      const res = await markReadyToLodgeAction(file.id, false);
      if (!res.success) {
        if (res.code === 'checklist_incomplete') {
          setIncompleteOpen(true);
        } else if (res.error) {
          toast.error(res.error);
        }
      } else {
        toast.success(t('toasts.readyToLodgeSuccess'));
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : tCommon('error'));
    } finally {
      setActionLoading(false);
    }
  };

  // Step 2b: Confirm incomplete checklist and mark ready anyway
  const handleConfirmIncomplete = async (reason: string) => {
    const res = await markReadyToLodgeAction(file.id, true, reason);
    if (res.success) {
      toast.success(t('toasts.readyToLodgeSuccess'));
    }
    return res;
  };

  // Step 3: Lodge declaration submit
  const handleLodgeSubmit = async (declarationNo: string, lodgedOn: string) => {
    return markDeclarationLodgedAction(file.id, {
      declarationNo,
      lodgedOn,
    });
  };

  const statusVariantMap: Record<DeclarationStatus, StatusVariant> = {
    not_started: 'neutral',
    in_preparation: 'warning',
    ready_to_lodge: 'teal',
    lodged: 'success',
  };

  const formattedBadFrom = badRequiredFrom ? formatDateDz(badRequiredFrom) : '';

  return (
    <div className="space-y-6">
      {/* 1. Header & Progression Card */}
      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between border-b">
          <div className="flex items-center gap-3">
            <CardTitle className="text-sm font-semibold">{t('title')}</CardTitle>
            <StatusBadge variant={statusVariantMap[declStatus]} dot>
              {t(`statuses.${declStatus}`)}
            </StatusBadge>
          </div>
          {declStatus === 'lodged' && file.declaration_no && (
            <div className="font-mono text-xs font-semibold text-muted-foreground">
              {file.declaration_no}
            </div>
          )}
        </CardHeader>

        <CardContent className="pt-4 space-y-5">
          {/* Progress Rail */}
          <nav aria-label={t('progressAria')} className="w-full overflow-x-auto py-2">
            <ol className="flex items-center min-w-[560px] justify-between relative gap-1 px-2">
              {DECLARATION_STEPS.map((step, idx) => {
                const isCompleted = idx < currentStepIdx;
                const isCurrent = idx === currentStepIdx;
                const isUpcoming = idx > currentStepIdx;

                return (
                  <li
                    key={step}
                    className={cn(
                      'flex-1 flex flex-col items-center text-center relative group',
                      idx !== DECLARATION_STEPS.length - 1 &&
                        'after:content-[""] after:absolute after:top-3.5 after:start-1/2 after:w-full after:h-0.5 after:-z-10',
                      idx !== DECLARATION_STEPS.length - 1 &&
                        (isCompleted ? 'after:bg-primary' : 'after:bg-muted')
                    )}
                  >
                    <div
                      className={cn(
                        'size-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all relative select-none',
                        isCompleted && 'bg-primary text-primary-foreground shadow-xs',
                        isCurrent &&
                          'bg-background border-2 border-primary text-primary ring-4 ring-primary/10 shadow-sm font-bold',
                        isUpcoming && 'bg-muted text-muted-foreground border border-border'
                      )}
                    >
                      {isCompleted ? (
                        <Check className="size-3.5 stroke-[2.5]" />
                      ) : isCurrent ? (
                        <CircleDot className="size-3.5 stroke-[2.5]" />
                      ) : (
                        <span>{idx + 1}</span>
                      )}
                    </div>

                    <span
                      className={cn(
                        'mt-2 text-xs truncate max-w-[110px] leading-tight select-none',
                        isCurrent
                          ? 'font-bold text-foreground'
                          : isCompleted
                          ? 'font-medium text-foreground/80'
                          : 'text-muted-foreground'
                      )}
                    >
                      {t(`statuses.${step}`)}
                    </span>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* Lodged Details Summary */}
          {declStatus === 'lodged' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-lg border bg-muted/20 text-xs">
              <div>
                <span className="text-muted-foreground block mb-0.5">{t('details.number')}</span>
                <span className="font-mono font-bold text-foreground text-sm">
                  {file.declaration_no || '—'}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block mb-0.5">{t('details.lodgedOn')}</span>
                <span className="font-medium text-foreground">
                  {file.declaration_lodged_on ? formatDateDz(file.declaration_lodged_on) : '—'}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block mb-0.5">{t('details.lodgedBy')}</span>
                <span className="font-medium text-foreground">
                  {file.lodged_by_name || '—'}
                </span>
              </div>
            </div>
          )}

          {/* Primary Action Buttons Bar */}
          {isOpen && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {/* State 1: not_started */}
              {declStatus === 'not_started' && (
                <div title={!mayPrepare ? t('tooltips.cannotPrepare') : undefined}>
                  <Button
                    type="button"
                    disabled={actionLoading || !canStartOrPrepare}
                    onClick={handleStartDeclaration}
                    className="font-medium"
                  >
                    {actionLoading ? '...' : t('actions.start')}
                  </Button>
                </div>
              )}

              {/* State 2: in_preparation */}
              {declStatus === 'in_preparation' && (
                <div title={!mayPrepare ? t('tooltips.cannotPrepare') : undefined}>
                  <Button
                    type="button"
                    disabled={actionLoading || !canStartOrPrepare}
                    onClick={handleMarkReady}
                    className="font-medium"
                  >
                    {actionLoading ? '...' : t('actions.markReady')}
                  </Button>
                </div>
              )}

              {/* State 3: ready_to_lodge */}
              {declStatus === 'ready_to_lodge' && maySeeLodge && (
                <>
                  <div
                    title={
                      !canSign
                        ? t('tooltips.cannotSign')
                        : undefined
                    }
                  >
                    <Button
                      type="button"
                      disabled={actionLoading || !canLodge}
                      onClick={() => setLodgeOpen(true)}
                      className="font-medium"
                    >
                      {t('actions.markLodged')}
                    </Button>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    disabled={actionLoading || !canStartOrPrepare}
                    onClick={handleStartDeclaration}
                    className="text-xs gap-1.5"
                  >
                    <ArrowLeft className="size-3.5" />
                    {actionLoading ? '...' : t('actions.backToPreparation')}
                  </Button>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2. Before Lodging Card (Readiness Checklist) */}
      <Card>
        <CardHeader className="pb-3 border-b">
          <CardTitle className="text-sm font-semibold">
            {t('readiness.title')}
          </CardTitle>
        </CardHeader>

        <CardContent className="pt-4 space-y-4 text-xs">
          {/* Missing BAD Alert if rule applies */}
          {badMissingWarning && (
            <div className="rounded-lg border border-warning/40 bg-warning-subtle/50 p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-warning-subtle-foreground font-medium">
                <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                <span>{t('readiness.badMissingAlert', { date: formattedBadFrom })}</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0 text-xs h-7 border-warning/60 hover:bg-warning-subtle"
                onClick={onOpenDeliveryOrder}
              >
                {t('readiness.recordDeliveryOrder')}
              </Button>
            </div>
          )}

          {/* 3 Verification Rows */}
          <div className="divide-y rounded-lg border bg-card">
            {/* Row 1: Delivery Order */}
            {badRequiredRule && (
              <div className="p-3.5 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  {hasDeliveryOrder ? (
                    <CheckCircle2 className="size-4 text-success shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="size-4 text-destructive shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-medium text-foreground">
                      {hasDeliveryOrder
                        ? t('readiness.badRecorded', { number: file.delivery_order_no || '' })
                        : t('readiness.badMissing')}
                    </p>
                    <p className="text-muted-foreground mt-0.5">
                      {t('readiness.badRequiredFrom', { date: formattedBadFrom })}
                    </p>
                  </div>
                </div>

                {!hasDeliveryOrder && isOpen && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-primary text-xs h-7 shrink-0 gap-1"
                    onClick={onOpenDeliveryOrder}
                  >
                    <span>{t('readiness.recordDeliveryOrder')}</span>
                    <ExternalLink className="size-3" />
                  </Button>
                )}
              </div>
            )}

            {/* Row 2: Required Documents Ratio */}
            <div className="p-3.5 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                {allDocsVerified ? (
                  <CheckCircle2 className="size-4 text-success shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="size-4 text-warning shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-medium text-foreground">
                    {t('readiness.docsRatio', {
                      verified: verifiedCount,
                      total: totalChecklist,
                    })}
                  </p>
                  <p className="text-muted-foreground mt-0.5">
                    {allDocsVerified
                      ? t('readiness.docsAllVerified')
                      : t('readiness.docsWarning')}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-primary text-xs h-7 shrink-0 gap-1"
                onClick={() => onNavigateTab('documents')}
              >
                <span>{t('readiness.viewDocuments')}</span>
                <ExternalLink className="size-3" />
              </Button>
            </div>

            {/* Row 3: Signing Authority */}
            <div className="p-3.5 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                {canSign ? (
                  <ShieldCheck className="size-4 text-success shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="size-4 text-warning shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-medium text-foreground">
                    {canSign
                      ? t('readiness.canSignYes')
                      : t('readiness.canSignNo')}
                  </p>
                  <p className="text-muted-foreground mt-0.5">
                    {canSign
                      ? t('readiness.canSignYesHelp')
                      : t('readiness.canSignNoHelp')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. Customs Channel Card (Appears once lodged) */}
      {declStatus === 'lodged' && (
        <Card>
          <CardHeader className="pb-3 border-b flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold">
              {t('channel.title')}
            </CardTitle>
            {file.customs_channel && (
              <StatusBadge
                variant={
                  file.customs_channel === 'green'
                    ? 'success'
                    : file.customs_channel === 'orange'
                    ? 'warning'
                    : 'destructive'
                }
                dot
              >
                {t(`channel.names.${file.customs_channel}`)}
              </StatusBadge>
            )}
          </CardHeader>

          <CardContent className="pt-4 text-xs space-y-4">
            {!file.customs_channel ? (
              <div className="rounded-lg border border-dashed p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-muted/20">
                <div className="space-y-1">
                  <p className="font-medium text-foreground">
                    {t('channel.unknown')}
                  </p>
                  <p className="text-muted-foreground">
                    {t('channel.unknownHelp')}
                  </p>
                </div>
                {isOpen && (
                  <Button
                    type="button"
                    disabled={!canChangeStage}
                    onClick={onOpenChannelDialog}
                    className="shrink-0 text-xs"
                  >
                    {t('channel.recordButton')}
                  </Button>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-lg border bg-muted/20 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'size-3 rounded-full shrink-0',
                        file.customs_channel === 'green'
                          ? 'bg-success'
                          : file.customs_channel === 'orange'
                          ? 'bg-warning'
                          : 'bg-destructive'
                      )}
                    />
                    <span className="font-semibold text-foreground text-sm">
                      {t(`channel.labels.${file.customs_channel}`)}
                    </span>
                  </div>

                  {isOpen && canChangeStage && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={onOpenChannelDialog}
                      className="text-xs h-7"
                    >
                      {t('channel.changeButton')}
                    </Button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-muted-foreground pt-1 border-t">
                  <div>
                    <span className="block">{t('channel.recordedOn')}:</span>
                    <span className="font-medium text-foreground">
                      {file.channel_recorded_on
                        ? formatDateDz(file.channel_recorded_on)
                        : '—'}
                    </span>
                  </div>
                  {file.customs_channel !== 'green' && (
                    <div>
                      <span className="block">{t('channel.inspectionOn')}:</span>
                      <span className="font-medium text-foreground">
                        {file.inspection_on
                          ? formatDateDz(file.inspection_on)
                          : t('channel.notScheduled')}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* 3b. ALCES / SIGAD Customs Systems (D10) Card */}
      <Card>
        <CardHeader className="pb-3 border-b flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <ScrollText className="size-4 text-primary" />
            <CardTitle className="text-sm font-semibold">
              {tExport('card.title')}
            </CardTitle>
          </div>
          <StatusBadge
            variant={file.client_nif && file.bill_of_lading_no ? 'success' : 'warning'}
            dot
          >
            {file.client_nif && file.bill_of_lading_no
              ? tExport('card.statusReady')
              : tExport('card.statusIncomplete')}
          </StatusBadge>
        </CardHeader>

        <CardContent className="pt-4 text-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-muted/20 p-3.5 rounded-lg border">
            <div className="space-y-1">
              <p className="font-medium text-foreground">
                {tExport('card.description')}
              </p>
              <p className="text-muted-foreground text-[11px]">
                {file.declaration_no
                  ? `N° Déclaration: ${file.declaration_no}`
                  : 'Fichier prêt pour génération avant ou après attribution du numéro ALCES.'}
              </p>
            </div>

            {onOpenAlcesExport && (
              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                <Button
                  type="button"
                  size="sm"
                  onClick={onOpenAlcesExport}
                  className="gap-1.5 h-8 text-xs font-medium flex-1 sm:flex-initial"
                >
                  <ScrollText className="size-3.5" />
                  <span>{tExport('card.openDialog')}</span>
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 4. Declaration Notes Card */}
      <DeclarationNotesCard
        key={file.id + (file.declaration_notes ?? '')}
        fileId={file.id}
        initialNotes={file.declaration_notes || ''}
        isOpen={isOpen}
        canUpdate={canUpdate}
      />

      {/* Incomplete Checklist Confirm Dialog */}
      <ConfirmIncompleteDialog
        open={incompleteOpen}
        onOpenChange={setIncompleteOpen}
        unverifiedItems={unverifiedItems}
        onConfirm={handleConfirmIncomplete}
      />

      {/* Lodge Declaration Dialog */}
      <LodgeDeclarationDialog
        open={lodgeOpen}
        onOpenChange={setLodgeOpen}
        deliveryOrderNo={file.delivery_order_no}
        deliveryOrderReceivedOn={file.delivery_order_received_on}
        badRequiredRule={badRequiredRule}
        badRequiredFrom={badRequiredFrom}
        onOpenDeliveryOrder={onOpenDeliveryOrder}
        onSubmit={handleLodgeSubmit}
      />
    </div>
  );
}

interface DeclarationNotesCardProps {
  fileId: string;
  initialNotes: string;
  isOpen: boolean;
  canUpdate: boolean;
}

function DeclarationNotesCard({
  fileId,
  initialNotes,
  isOpen,
  canUpdate,
}: DeclarationNotesCardProps) {
  const t = useTranslations('declaration.notes');
  const tCommon = useTranslations('common');
  const [notes, setNotes] = React.useState(initialNotes);
  const [notesLoading, setNotesLoading] = React.useState(false);

  const handleSaveNotes = async () => {
    if (!isOpen || !canUpdate) return;
    setNotesLoading(true);
    try {
      const res = await updateDeclarationNotesAction(fileId, { notes });
      if (res.success) {
        toast.success(tCommon('success'));
      } else if (res.error) {
        toast.error(res.error);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : tCommon('error'));
    } finally {
      setNotesLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3 border-b flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-semibold">{t('title')}</CardTitle>
        <span className="text-[11px] text-muted-foreground">
          {notes.length} / 2000
        </span>
      </CardHeader>
      <CardContent className="pt-4 space-y-3 text-xs">
        <div className="space-y-1.5">
          <Label htmlFor="decl-notes" className="text-xs text-muted-foreground">
            {t('label')}
          </Label>
          <Textarea
            id="decl-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={!isOpen || !canUpdate || notesLoading}
            placeholder={t('placeholder')}
            rows={4}
            maxLength={2000}
            className="resize-none text-xs"
          />
        </div>

        {isOpen && canUpdate && (
          <div className="flex justify-end">
            <Button
              type="button"
              size="sm"
              disabled={
                notesLoading ||
                notes.trim() === initialNotes.trim()
              }
              onClick={handleSaveNotes}
              className="text-xs h-8"
            >
              {notesLoading ? '...' : t('saveButton')}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

