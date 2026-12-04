'use client';

import { ChangeStageDialog } from './change-stage-dialog';
import { DeliveryOrderDialog } from './delivery-order-dialog';
import { ChannelDialog } from './channel-dialog';
import { WhatsAppShareDialog } from './whatsapp-share-dialog';
import { DutyCalculatorDialog } from '@/components/calculator/duty-calculator-dialog';
import { AlcesExportDialog } from './alces-export-dialog';
import type { StageKey } from './stage-rail';
import type { ContainerRow } from './containers-manager';
import type { ActionResult } from '@/lib/errors';
import type { Database } from '@/types/database';
import type { ShippingFileDetail } from './file-detail-types';

interface FileDetailDialogsProps {
  file: ShippingFileDetail;
  containers: ContainerRow[];
  firmName?: string | null;
  changeStageOpen: boolean;
  setChangeStageOpen: (open: boolean) => void;
  deliveryOrderOpen: boolean;
  setDeliveryOrderOpen: (open: boolean) => void;
  channelOpen: boolean;
  setChannelOpen: (open: boolean) => void;
  whatsappOpen: boolean;
  setWhatsappOpen: (open: boolean) => void;
  calculatorOpen: boolean;
  setCalculatorOpen: (open: boolean) => void;
  alcesExportOpen: boolean;
  setAlcesExportOpen: (open: boolean) => void;
  onChangeStageSubmit: (toStage: StageKey, note?: string) => Promise<ActionResult>;
  onDeliveryOrderSubmit: (number: string, receivedOn: string) => Promise<ActionResult>;
  onChannelSubmit: (
    channel: Database['public']['Enums']['customs_channel'],
    inspectionOn?: string | null,
  ) => Promise<ActionResult>;
}

export function FileDetailDialogs({
  file,
  containers,
  firmName,
  changeStageOpen,
  setChangeStageOpen,
  deliveryOrderOpen,
  setDeliveryOrderOpen,
  channelOpen,
  setChannelOpen,
  whatsappOpen,
  setWhatsappOpen,
  calculatorOpen,
  setCalculatorOpen,
  alcesExportOpen,
  setAlcesExportOpen,
  onChangeStageSubmit,
  onDeliveryOrderSubmit,
  onChannelSubmit,
}: FileDetailDialogsProps) {
  return (
    <>
      <ChangeStageDialog
        open={changeStageOpen}
        onOpenChange={setChangeStageOpen}
        currentStage={file.stage}
        declarationStatus={file.declaration_status}
        onSubmit={onChangeStageSubmit}
      />

      <DeliveryOrderDialog
        open={deliveryOrderOpen}
        onOpenChange={setDeliveryOrderOpen}
        fileId={file.id}
        initialNumber={file.delivery_order_no}
        initialDate={file.delivery_order_received_on}
        onSubmit={onDeliveryOrderSubmit}
      />

      <ChannelDialog
        open={channelOpen}
        onOpenChange={setChannelOpen}
        initialChannel={file.customs_channel}
        initialInspectionDate={file.inspection_on}
        onSubmit={onChannelSubmit}
      />

      <WhatsAppShareDialog
        open={whatsappOpen}
        onOpenChange={setWhatsappOpen}
        file={file}
        containers={containers}
        firmName={firmName}
        clientPhone={file.client_phone}
      />

      <DutyCalculatorDialog
        open={calculatorOpen}
        onOpenChange={setCalculatorOpen}
        initialInvoiceAmount={file.invoice_amount}
        initialCurrency={file.invoice_currency}
        fileNumber={file.number}
        clientName={file.client_name}
        goodsDescription={file.goods_description}
        firmName={firmName}
      />

      <AlcesExportDialog
        open={alcesExportOpen}
        onOpenChange={setAlcesExportOpen}
        file={file}
        containers={containers}
        firmName={firmName}
      />
    </>
  );
}
