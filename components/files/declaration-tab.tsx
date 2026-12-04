'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { todayDz, formatDateDz } from '@/lib/format';
import { isBadRequired } from '@/lib/domain/rules';
import {
  startDeclarationAction,
  markReadyToLodgeAction,
  markDeclarationLodgedAction,
} from '@/app/(app)/files/actions/declaration';
import { ConfirmIncompleteDialog } from './confirm-incomplete-dialog';
import { LodgeDeclarationDialog } from './lodge-declaration-dialog';
import {
  DeclarationProgressCard,
  type DeclarationStatus,
} from './declaration-progress-card';
import { DeclarationReadinessCard } from './declaration-readiness-card';
import { DeclarationChannelCard } from './declaration-channel-card';
import { DeclarationAlcesCard } from './declaration-alces-card';
import { DeclarationNotesCard } from './declaration-notes-card';
import type { ShippingFileDetail } from './file-detail-types';
import type { ChecklistRowItem } from '@/components/documents/document-list';

export type { DeclarationStatus } from './declaration-progress-card';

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
  const tErrors = useTranslations('errors');

  const isOpen = file.status === 'open';
  const declStatus = file.declaration_status as DeclarationStatus;

  const [incompleteOpen, setIncompleteOpen] = React.useState(false);
  const [lodgeOpen, setLodgeOpen] = React.useState(false);
  const [actionLoading, setActionLoading] = React.useState(false);

  const unverifiedItems = React.useMemo(
    () =>
      checklist
        .filter(
          (item): item is typeof item & { status: 'missing' | 'pending' | 'rejected' } =>
            item.status !== 'verified',
        )
        .map((item) => ({
          document_type_id: item.document_type_id,
          document_type_name: item.document_type_name,
          status: item.status,
        })),
    [checklist],
  );

  const verifiedCount = checklist.filter((item) => item.status === 'verified').length;
  const totalChecklist = checklist.length;
  const allDocsVerified = totalChecklist > 0 && verifiedCount === totalChecklist;

  const hasDeliveryOrder = Boolean(
    file.delivery_order_no?.trim() && file.delivery_order_received_on,
  );
  const badAppliesToday = isBadRequired(badRequiredRule, badRequiredFrom, todayDz());
  const badMissingWarning =
    badRequiredRule && badAppliesToday && !hasDeliveryOrder && declStatus !== 'lodged';

  const mayPrepare = undeclaredMayPrepare || canSign;
  const canStartOrPrepare = canPrepareDeclarations && mayPrepare && isOpen;
  const maySeeLodge = (canPrepareDeclarations || canSignDeclarations) && isOpen;
  const canLodge = canSign && isOpen;

  const handleStartDeclaration = async () => {
    if (!canStartOrPrepare) return;
    setActionLoading(true);
    try {
      const res = await startDeclarationAction(file.id);
      if (!res.ok) toast.error(res.error);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : tCommon('error'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarkReady = async () => {
    if (!canStartOrPrepare) return;
    setActionLoading(true);
    try {
      const res = await markReadyToLodgeAction(file.id, false);
      if (!res.ok) {
        if (res.error === tErrors('rpc.checklist_incomplete')) setIncompleteOpen(true);
        else toast.error(res.error);
      } else {
        toast.success(t('toasts.readyToLodgeSuccess'));
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : tCommon('error'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmIncomplete = async (reason: string) => {
    const res = await markReadyToLodgeAction(file.id, true, reason);
    if (res.ok) toast.success(t('toasts.readyToLodgeSuccess'));
    return res;
  };

  const formattedBadFrom = badRequiredFrom ? formatDateDz(badRequiredFrom) : '';

  return (
    <div className="space-y-6">
      <DeclarationProgressCard
        file={file}
        declStatus={declStatus}
        isOpen={isOpen}
        mayPrepare={mayPrepare}
        canStartOrPrepare={canStartOrPrepare}
        maySeeLodge={maySeeLodge}
        canSign={canSign}
        canLodge={canLodge}
        actionLoading={actionLoading}
        onStartDeclaration={handleStartDeclaration}
        onMarkReady={handleMarkReady}
        onOpenLodge={() => setLodgeOpen(true)}
      />

      <DeclarationReadinessCard
        isOpen={isOpen}
        badRequiredRule={badRequiredRule}
        badMissingWarning={badMissingWarning}
        hasDeliveryOrder={hasDeliveryOrder}
        deliveryOrderNo={file.delivery_order_no}
        formattedBadFrom={formattedBadFrom}
        verifiedCount={verifiedCount}
        totalChecklist={totalChecklist}
        allDocsVerified={allDocsVerified}
        canSign={canSign}
        onOpenDeliveryOrder={onOpenDeliveryOrder}
        onNavigateDocuments={() => onNavigateTab('documents')}
      />

      {declStatus === 'lodged' && (
        <DeclarationChannelCard
          file={file}
          isOpen={isOpen}
          canChangeStage={canChangeStage}
          onOpenChannelDialog={onOpenChannelDialog}
        />
      )}

      <DeclarationAlcesCard file={file} onOpenAlcesExport={onOpenAlcesExport} />

      <DeclarationNotesCard
        key={file.id + (file.declaration_notes ?? '')}
        fileId={file.id}
        initialNotes={file.declaration_notes || ''}
        isOpen={isOpen}
        canUpdate={canUpdate}
      />

      <ConfirmIncompleteDialog
        open={incompleteOpen}
        onOpenChange={setIncompleteOpen}
        unverifiedItems={unverifiedItems}
        onConfirm={handleConfirmIncomplete}
      />

      <LodgeDeclarationDialog
        open={lodgeOpen}
        onOpenChange={setLodgeOpen}
        deliveryOrderNo={file.delivery_order_no}
        deliveryOrderReceivedOn={file.delivery_order_received_on}
        badRequiredRule={badRequiredRule}
        badRequiredFrom={badRequiredFrom}
        onOpenDeliveryOrder={onOpenDeliveryOrder}
        onSubmit={(declarationNo, lodgedOn) =>
          markDeclarationLodgedAction(file.id, { declarationNo, lodgedOn })
        }
      />
    </div>
  );
}
