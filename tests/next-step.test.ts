import { describe, it, expect } from 'vitest';
import { nextStep, FileNextStepData, ChecklistItemData } from '@/lib/domain/next-step';

describe('nextStep Domain Function', () => {
  const baseOpenDocReadyFile: FileNextStepData = {
    id: 'file-1',
    status: 'open',
    stage: 'declaration',
    arrived_on: '2026-11-01',
    delivery_order_no: 'BAD-12345',
    delivery_order_received_on: '2026-11-05',
    declaration_status: 'ready_to_lodge',
    customs_channel: null,
  };

  const verifiedChecklist: ChecklistItemData[] = [
    { required: true, status: 'verified' },
  ];

  it('returns null for closed files', () => {
    const file: FileNextStepData = {
      ...baseOpenDocReadyFile,
      status: 'closed',
    };
    expect(nextStep(file, verifiedChecklist)).toBeNull();
  });

  it('returns null for cancelled files', () => {
    const file: FileNextStepData = {
      ...baseOpenDocReadyFile,
      status: 'cancelled',
    };
    expect(nextStep(file, verifiedChecklist)).toBeNull();
  });

  it('Rule 1: pre_domiciliation or shipment suggests moving to next stage', () => {
    const filePre: FileNextStepData = {
      id: 'f1',
      status: 'open',
      stage: 'pre_domiciliation',
    };
    expect(nextStep(filePre, [])?.key).toBe('move_next_stage');

    const fileShipment: FileNextStepData = {
      id: 'f2',
      status: 'open',
      stage: 'shipment',
    };
    expect(nextStep(fileShipment, [])?.key).toBe('move_next_stage');
  });

  it('Rule 2: suggests uploading missing or rejected required documents when declaration is not lodged', () => {
    const file: FileNextStepData = {
      id: 'f3',
      status: 'open',
      stage: 'arrival',
      declaration_status: 'not_started',
    };
    const missingChecklist: ChecklistItemData[] = [
      { required: true, status: 'missing' },
    ];
    expect(nextStep(file, missingChecklist)?.key).toBe('upload_missing_docs');

    const rejectedChecklist: ChecklistItemData[] = [
      { required: true, status: 'rejected' },
    ];
    expect(nextStep(file, rejectedChecklist)?.key).toBe('upload_missing_docs');
  });

  it('Rule 3: suggests verifying documents when required documents are pending and declaration not lodged', () => {
    const file: FileNextStepData = {
      id: 'f4',
      status: 'open',
      stage: 'arrival',
      declaration_status: 'not_started',
    };
    const pendingChecklist: ChecklistItemData[] = [
      { required: true, status: 'pending' },
    ];
    expect(nextStep(file, pendingChecklist)?.key).toBe('verify_docs');
  });

  it('Rule 4: stage arrival without arrived_on suggests recording arrival date', () => {
    const file: FileNextStepData = {
      id: 'f5',
      status: 'open',
      stage: 'arrival',
      arrived_on: null,
      declaration_status: 'not_started',
    };
    expect(nextStep(file, verifiedChecklist)?.key).toBe('record_arrival');
  });

  it('Rule 5: missing delivery order suggests recording delivery order', () => {
    const file: FileNextStepData = {
      id: 'f6',
      status: 'open',
      stage: 'arrival',
      arrived_on: '2026-11-01',
      delivery_order_no: null,
      delivery_order_received_on: null,
      declaration_status: 'not_started',
    };
    expect(nextStep(file, verifiedChecklist)?.key).toBe('record_delivery_order');
  });

  it('Rule 6a: declaration not_started suggests starting declaration', () => {
    const file: FileNextStepData = {
      id: 'f7',
      status: 'open',
      stage: 'declaration',
      arrived_on: '2026-11-01',
      delivery_order_no: 'BAD-123',
      delivery_order_received_on: '2026-11-02',
      declaration_status: 'not_started',
    };
    expect(nextStep(file, verifiedChecklist)?.key).toBe('start_declaration');
  });

  it('Rule 6b: declaration in_preparation suggests marking ready to lodge', () => {
    const file: FileNextStepData = {
      id: 'f8',
      status: 'open',
      stage: 'declaration',
      arrived_on: '2026-11-01',
      delivery_order_no: 'BAD-123',
      delivery_order_received_on: '2026-11-02',
      declaration_status: 'in_preparation',
    };
    expect(nextStep(file, verifiedChecklist)?.key).toBe('mark_ready_to_lodge');
  });

  it('Rule 6c: declaration ready_to_lodge suggests marking lodged if user can sign', () => {
    const file: FileNextStepData = {
      ...baseOpenDocReadyFile,
      declaration_status: 'ready_to_lodge',
    };
    expect(nextStep(file, verifiedChecklist, { can_sign: true })?.key).toBe(
      'mark_declaration_lodged'
    );
  });

  it('Rule 6d: declaration ready_to_lodge suggests waiting for delegate if user cannot sign', () => {
    const file: FileNextStepData = {
      ...baseOpenDocReadyFile,
      declaration_status: 'ready_to_lodge',
    };
    expect(nextStep(file, verifiedChecklist, { can_sign: false })?.key).toBe(
      'waiting_delegate'
    );
  });

  it('Rule 7: declaration lodged with no customs channel suggests recording channel', () => {
    const file: FileNextStepData = {
      ...baseOpenDocReadyFile,
      declaration_status: 'lodged',
      customs_channel: null,
    };
    expect(nextStep(file, verifiedChecklist)?.key).toBe('record_channel');
  });

  it('Rule 8: stage inspection suggests moving to duties after checks', () => {
    const file: FileNextStepData = {
      ...baseOpenDocReadyFile,
      stage: 'inspection',
      declaration_status: 'lodged',
      customs_channel: 'orange',
    };
    expect(nextStep(file, verifiedChecklist)?.key).toBe('move_duties_after_inspection');
  });

  it('Rule 9: stage duties checks duties settled date before moving to release', () => {
    const fileNoDuties: FileNextStepData = {
      ...baseOpenDocReadyFile,
      stage: 'duties',
      declaration_status: 'lodged',
      customs_channel: 'green',
      duties_settled_on: null,
    };
    expect(nextStep(fileNoDuties, verifiedChecklist)?.key).toBe('record_duties_settled');

    const fileDutiesSettled: FileNextStepData = {
      ...fileNoDuties,
      duties_settled_on: '2026-11-10',
    };
    expect(nextStep(fileDutiesSettled, verifiedChecklist)?.key).toBe('move_release');
  });

  it('Rule 10: stage release checks release date, then removal date, then moves to delivery', () => {
    const fileNotReleased: FileNextStepData = {
      ...baseOpenDocReadyFile,
      stage: 'release',
      declaration_status: 'lodged',
      customs_channel: 'green',
      duties_settled_on: '2026-11-10',
      released_on: null,
    };
    expect(nextStep(fileNotReleased, verifiedChecklist)?.key).toBe('record_released');

    const fileNotRemoved: FileNextStepData = {
      ...fileNotReleased,
      released_on: '2026-11-12',
      removed_on: null,
    };
    expect(nextStep(fileNotRemoved, verifiedChecklist)?.key).toBe('record_removed');

    const fileRemoved: FileNextStepData = {
      ...fileNotRemoved,
      removed_on: '2026-11-14',
    };
    expect(nextStep(fileRemoved, verifiedChecklist)?.key).toBe('move_delivery_invoicing');
  });

  it('Rule 11: stage delivery_invoicing checks delivery date then suggests closing file', () => {
    const fileNotDelivered: FileNextStepData = {
      ...baseOpenDocReadyFile,
      stage: 'delivery_invoicing',
      declaration_status: 'lodged',
      customs_channel: 'green',
      delivered_on: null,
    };
    expect(nextStep(fileNotDelivered, verifiedChecklist)?.key).toBe('record_delivered');

    const fileDelivered: FileNextStepData = {
      ...fileNotDelivered,
      delivered_on: '2026-11-16',
    };
    expect(nextStep(fileDelivered, verifiedChecklist)?.key).toBe('close_file');
  });
});
