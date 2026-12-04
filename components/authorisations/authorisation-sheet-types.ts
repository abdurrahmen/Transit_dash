export type AuthorisationStatus = 'to_request' | 'requested' | 'obtained' | 'refused';

export interface AuthorisationClientOption {
  id: string;
  name: string;
}

export interface AuthorisationFileOption {
  id: string;
  number: string;
  client_id: string;
  status: string;
}

export interface AuthorisationDetail {
  id: string;
  client_id: string;
  file_id: string | null;
  kind: string;
  issuing_body: string | null;
  reference: string | null;
  status: AuthorisationStatus;
  requested_on: string | null;
  obtained_on: string | null;
  expires_on: string | null;
  single_window_entered_on: string | null;
  document_id: string | null;
  notes: string | null;
  document?: {
    id: string;
    current_version_id: string | null;
    original_name: string | null;
  } | null;
}

export interface AuthorisationSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  firmId: string;
  authorisation?: AuthorisationDetail | null;
  defaultClientId?: string;
  defaultFileId?: string;
  defaultStatus?: AuthorisationStatus;
  clients: AuthorisationClientOption[];
  files: AuthorisationFileOption[];
  documentTypeId?: string;
  canWrite: boolean;
  onSuccess?: () => void;
}

export interface AttachedDocInfo {
  versionId: string | null;
  originalName: string | null;
}
