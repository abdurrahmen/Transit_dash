'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale } from 'next-intl';
import { FileDetailHeader } from './file-detail-header';
import { FileDetailTabs } from './file-detail-tabs';
import { FileDetailSidebar } from './file-detail-sidebar';
import { FileDetailDialogs } from './file-detail-dialogs';
import { resolveLocale } from '@/lib/i18n/locale';
import { todayDz } from '@/lib/format';
import { nextStep } from '@/lib/domain/next-step';
import type { Database } from '@/types/database';
import type { StageKey } from './stage-rail';
import {
  updateFileShipmentAction,
  updateFileCustomsAction,
} from '@/app/(app)/files/actions/crud';
import {
  changeStageAction,
  recordDeliveryOrderAction,
  recordChannelResultAction,
  assignFilesAction,
  closeFileAction,
  cancelFileAction,
} from '@/app/(app)/files/actions/stage';
import type { FileDetailViewProps } from './file-detail-types';

export type { ShippingFileDetail, DeadlineItem } from './file-detail-types';

export function FileDetailView(props: FileDetailViewProps) {
  const {
    file,
    deadlines,
    containers,
    assignees,
    canUpdate,
    canChangeStage,
    canAssign,
    canClose,
    canCancel,
    canSign,
    checklist = [],
    canReadAudit = false,
    firmName,
  } = props;

  const router = useRouter();
  const searchParams = useSearchParams();
  const locale = resolveLocale(useLocale());

  const [activeTab, setActiveTab] = React.useState(searchParams.get('tab') || 'overview');
  const [changeStageOpen, setChangeStageOpen] = React.useState(false);
  const [deliveryOrderOpen, setDeliveryOrderOpen] = React.useState(false);
  const [channelOpen, setChannelOpen] = React.useState(false);
  const [whatsappOpen, setWhatsappOpen] = React.useState(false);
  const [calculatorOpen, setCalculatorOpen] = React.useState(false);
  const [alcesExportOpen, setAlcesExportOpen] = React.useState(false);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', tab);
    router.replace(`?${params.toString()}`);
  };

  const isOpen = file.status === 'open';

  const step = React.useMemo(
    () =>
      nextStep(
        {
          id: file.id,
          status: file.status,
          stage: file.stage,
          arrived_on: file.arrived_on,
          delivery_order_no: file.delivery_order_no,
          delivery_order_received_on: file.delivery_order_received_on,
          declaration_status: file.declaration_status,
          customs_channel: file.customs_channel,
          inspection_on: file.inspection_on,
          duties_settled_on: file.duties_settled_on,
          released_on: file.released_on,
          removed_on: file.removed_on,
          delivered_on: file.delivered_on,
        },
        checklist.map((c) => ({ required: true, status: c.status })),
        { can_sign: canSign },
      ),
    [file, checklist, canSign],
  );

  const handleCloseSubmit = () => closeFileAction(file.id);

  const handleNextStepDialog = (
    dialog: 'change_stage' | 'delivery_order' | 'channel' | 'declaration_lodged' | 'close_file',
  ) => {
    if (dialog === 'change_stage') setChangeStageOpen(true);
    if (dialog === 'delivery_order') setDeliveryOrderOpen(true);
    if (dialog === 'channel') setChannelOpen(true);
    if (dialog === 'declaration_lodged') handleTabChange('declaration');
    if (dialog === 'close_file') handleCloseSubmit();
  };

  const handleSetTodayCustoms = async (
    field: 'inspection_on' | 'duties_settled_on' | 'released_on' | 'removed_on' | 'delivered_on',
  ) => {
    if (!isOpen || !canUpdate) return;
    const today = todayDz();
    await updateFileCustomsAction(file.id, file.updated_at, {
      declarationNotes: file.declaration_notes,
      inspectionOn: field === 'inspection_on' ? today : file.inspection_on,
      dutiesSettledOn: field === 'duties_settled_on' ? today : file.duties_settled_on,
      releasedOn: field === 'released_on' ? today : file.released_on,
      removedOn: field === 'removed_on' ? today : file.removed_on,
      deliveredOn: field === 'delivered_on' ? today : file.delivered_on,
    });
  };

  const handleSetTodayArrival = async () => {
    if (!isOpen || !canUpdate) return;
    await updateFileShipmentAction(file.id, file.updated_at, {
      billOfLadingNo: file.bill_of_lading_no,
      shippingLine: file.shipping_line,
      vesselName: file.vessel_name,
      loadingPort: file.loading_port,
      dischargePort: file.discharge_port,
      originCountry: file.origin_country,
      incoterm: file.incoterm,
      expectedArrivalOn: file.expected_arrival_on,
      arrivedOn: todayDz(),
    });
  };

  return (
    <div className="space-y-6">
      <FileDetailHeader
        file={file}
        isOpen={isOpen}
        locale={locale}
        canUpdate={canUpdate}
        canChangeStage={canChangeStage}
        canAssign={canAssign}
        canClose={canClose}
        canCancel={canCancel}
        canReadAudit={canReadAudit}
        assignees={assignees}
        onOpenChangeStage={() => setChangeStageOpen(true)}
        onOpenWhatsApp={() => setWhatsappOpen(true)}
        onOpenCalculator={() => setCalculatorOpen(true)}
        onOpenAlcesExport={() => setAlcesExportOpen(true)}
        onAssignSubmit={(assigneeId) => assignFilesAction([file.id], assigneeId)}
        onCloseSubmit={handleCloseSubmit}
        onCancelSubmit={(reason) => cancelFileAction(file.id, { reason })}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-6">
          <FileDetailTabs
            props={props}
            activeTab={activeTab}
            isOpen={isOpen}
            locale={locale}
            onTabChange={handleTabChange}
            onSetTodayArrival={handleSetTodayArrival}
            onSetTodayCustoms={handleSetTodayCustoms}
            onOpenCalculator={() => setCalculatorOpen(true)}
            onOpenDeliveryOrder={() => setDeliveryOrderOpen(true)}
            onOpenChannel={() => setChannelOpen(true)}
            onOpenAlcesExport={() => setAlcesExportOpen(true)}
          />
        </div>

        <FileDetailSidebar
          file={file}
          deadlines={deadlines}
          step={step}
          locale={locale}
          onNavigateTab={handleTabChange}
          onOpenDialog={handleNextStepDialog}
        />
      </div>

      <FileDetailDialogs
        file={file}
        containers={containers}
        firmName={firmName}
        changeStageOpen={changeStageOpen}
        setChangeStageOpen={setChangeStageOpen}
        deliveryOrderOpen={deliveryOrderOpen}
        setDeliveryOrderOpen={setDeliveryOrderOpen}
        channelOpen={channelOpen}
        setChannelOpen={setChannelOpen}
        whatsappOpen={whatsappOpen}
        setWhatsappOpen={setWhatsappOpen}
        calculatorOpen={calculatorOpen}
        setCalculatorOpen={setCalculatorOpen}
        alcesExportOpen={alcesExportOpen}
        setAlcesExportOpen={setAlcesExportOpen}
        onChangeStageSubmit={(toStage: StageKey, note?: string) =>
          changeStageAction(file.id, { toStage, note })
        }
        onDeliveryOrderSubmit={(number, receivedOn) =>
          recordDeliveryOrderAction(file.id, { number, receivedOn })
        }
        onChannelSubmit={(
          channel: Database['public']['Enums']['customs_channel'],
          inspectionOn?: string | null,
        ) => recordChannelResultAction(file.id, { channel, inspectionOn })}
      />
    </div>
  );
}
