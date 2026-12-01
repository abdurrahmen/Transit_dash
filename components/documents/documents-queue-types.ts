export interface QueueToVerifyItem {
  version_id: string;
  document_id: string;
  file_id: string | null;
  file_number: string | null;
  client_id: string;
  client_name: string;
  document_type_id: string;
  document_type_name: string;
  document_type_scope: 'file' | 'client';
  version_no: number;
  uploaded_by: string;
  uploader_name: string;
  uploaded_at: string;
  size_bytes: number;
  original_name: string;
}

export interface QueueRejectedItem {
  version_id: string;
  document_id: string;
  file_id: string | null;
  file_number: string | null;
  client_id: string;
  client_name: string;
  document_type_id: string;
  document_type_name: string;
  document_type_scope: 'file' | 'client';
  version_no: number;
  rejected_reason: string;
  rejected_by: string | null;
  rejector_name: string | null;
  verified_at: string | null;
  original_name: string;
}

export interface QueueMissingItem {
  file_id: string;
  file_number: string;
  client_id: string;
  client_name: string;
  document_type_id: string;
  document_type_name: string;
  document_type_scope: 'file' | 'client';
  document_id: string | null;
  assigned_to: string | null;
  assignee_name: string | null;
  next_deadline_on: string | null;
  days_left?: number | null;
  severity?: 'overdue' | 'soon' | 'ok' | null;
}

export interface FilterOption {
  id: string;
  name: string;
}

export interface UploadModalState {
  open: boolean;
  clientId: string;
  fileId?: string | null;
  documentTypeId: string;
  documentId?: string | null;
  title: string;
}
