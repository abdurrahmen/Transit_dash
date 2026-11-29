import type { Database } from '@/types/database';

export type StageKey = Database['public']['Enums']['stage_key'];
export type FileStatus = Database['public']['Enums']['file_status'];
export type DeclarationStatus = Database['public']['Enums']['declaration_status'];
export type CustomsChannel = Database['public']['Enums']['customs_channel'];

export interface FileNextStepData {
  id: string;
  status: FileStatus;
  stage: StageKey;
  arrived_on?: string | null;
  delivery_order_no?: string | null;
  delivery_order_received_on?: string | null;
  declaration_status?: DeclarationStatus;
  customs_channel?: CustomsChannel | null;
  inspection_on?: string | null;
  duties_settled_on?: string | null;
  released_on?: string | null;
  removed_on?: string | null;
  delivered_on?: string | null;
}

export interface ChecklistItemData {
  document_type_id?: string;
  required: boolean;
  status: 'missing' | 'pending' | 'verified' | 'rejected';
}

export interface NextStepContext {
  can_sign?: boolean;
}

export type NextStepActionKey =
  | 'move_next_stage'
  | 'upload_missing_docs'
  | 'verify_docs'
  | 'record_arrival'
  | 'record_delivery_order'
  | 'start_declaration'
  | 'mark_ready_to_lodge'
  | 'mark_declaration_lodged'
  | 'waiting_delegate'
  | 'record_channel'
  | 'move_duties_after_inspection'
  | 'record_duties_settled'
  | 'move_release'
  | 'record_released'
  | 'record_removed'
  | 'move_delivery_invoicing'
  | 'record_delivered'
  | 'close_file';

export interface NextStepResult {
  key: NextStepActionKey;
  labelKey: string;
  tab?: 'overview' | 'documents' | 'declaration';
  dialog?: 'change_stage' | 'delivery_order' | 'channel' | 'declaration_lodged' | 'close_file';
}

/**
 * Pure function determining the single recommended next action for a shipping file.
 * Returns null if file is closed or cancelled, or if no further step is needed.
 */
export function nextStep(
  file: FileNextStepData,
  checklist: ChecklistItemData[] = [],
  context: NextStepContext = {}
): NextStepResult | null {
  // Closed or cancelled files have no next step
  if (file.status !== 'open') {
    return null;
  }

  // 1. Stage pre_domiciliation or shipment: Move to the next stage
  if (file.stage === 'pre_domiciliation' || file.stage === 'shipment') {
    return {
      key: 'move_next_stage',
      labelKey: 'nextStep.moveNextStage',
      dialog: 'change_stage',
    };
  }

  const declStatus = file.declaration_status ?? 'not_started';
  const isDeclLodged = declStatus === 'lodged';

  // 2. Required document is missing or rejected, and declaration is not lodged: Upload missing documents
  const hasMissingOrRejected = checklist.some(
    (item) => item.required && (item.status === 'missing' || item.status === 'rejected')
  );
  if (hasMissingOrRejected && !isDeclLodged) {
    return {
      key: 'upload_missing_docs',
      labelKey: 'nextStep.uploadMissingDocs',
      tab: 'documents',
    };
  }

  // 3. Required document is pending, and declaration is not lodged: Verify documents
  const hasPending = checklist.some(
    (item) => item.required && item.status === 'pending'
  );
  if (hasPending && !isDeclLodged) {
    return {
      key: 'verify_docs',
      labelKey: 'nextStep.verifyDocs',
      tab: 'documents',
    };
  }

  // 4. Stage arrival with no arrived_on: Record the arrival date
  if (file.stage === 'arrival' && !file.arrived_on) {
    return {
      key: 'record_arrival',
      labelKey: 'nextStep.recordArrivalDate',
      tab: 'overview',
    };
  }

  // 5. No delivery order recorded: Record the delivery order
  const hasDeliveryOrder =
    Boolean(file.delivery_order_no) && Boolean(file.delivery_order_received_on);
  if (!hasDeliveryOrder) {
    return {
      key: 'record_delivery_order',
      labelKey: 'nextStep.recordDeliveryOrder',
      dialog: 'delivery_order',
    };
  }

  // 6. Declaration states
  if (declStatus === 'not_started') {
    return {
      key: 'start_declaration',
      labelKey: 'nextStep.startDeclaration',
      tab: 'declaration',
    };
  }
  if (declStatus === 'in_preparation') {
    return {
      key: 'mark_ready_to_lodge',
      labelKey: 'nextStep.markReadyToLodge',
      tab: 'declaration',
    };
  }
  if (declStatus === 'ready_to_lodge') {
    if (context.can_sign) {
      return {
        key: 'mark_declaration_lodged',
        labelKey: 'nextStep.markDeclarationLodged',
        dialog: 'declaration_lodged',
      };
    }
    return {
      key: 'waiting_delegate',
      labelKey: 'nextStep.waitingDelegateLodge',
      tab: 'declaration',
    };
  }

  // 7. Declaration lodged and no channel: Record the customs channel
  if (isDeclLodged && !file.customs_channel) {
    return {
      key: 'record_channel',
      labelKey: 'nextStep.recordChannel',
      dialog: 'channel',
    };
  }

  // 8. Stage inspection: Move to duties once checks are done
  if (file.stage === 'inspection') {
    return {
      key: 'move_duties_after_inspection',
      labelKey: 'nextStep.moveDutiesAfterInspection',
      dialog: 'change_stage',
    };
  }

  // 9. Stage duties: Record duties settled, then move to release
  if (file.stage === 'duties') {
    if (!file.duties_settled_on) {
      return {
        key: 'record_duties_settled',
        labelKey: 'nextStep.recordDutiesSettled',
        tab: 'overview',
      };
    }
    return {
      key: 'move_release',
      labelKey: 'nextStep.moveRelease',
      dialog: 'change_stage',
    };
  }

  // 10. Stage release: Record release date, then removal date, then move to delivery
  if (file.stage === 'release') {
    if (!file.released_on) {
      return {
        key: 'record_released',
        labelKey: 'nextStep.recordReleaseDate',
        tab: 'overview',
      };
    }
    if (!file.removed_on) {
      return {
        key: 'record_removed',
        labelKey: 'nextStep.recordRemovalDate',
        tab: 'overview',
      };
    }
    return {
      key: 'move_delivery_invoicing',
      labelKey: 'nextStep.moveDeliveryInvoicing',
      dialog: 'change_stage',
    };
  }

  // 11. Stage delivery_invoicing: Record delivery date, then close file
  if (file.stage === 'delivery_invoicing') {
    if (!file.delivered_on) {
      return {
        key: 'record_delivered',
        labelKey: 'nextStep.recordDeliveryDate',
        tab: 'overview',
      };
    }
    return {
      key: 'close_file',
      labelKey: 'nextStep.closeFile',
      dialog: 'close_file',
    };
  }

  return null;
}
