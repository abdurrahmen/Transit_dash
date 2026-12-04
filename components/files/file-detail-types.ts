import type { Database } from '@/types/database';
import type { AssigneeOption } from './file-header-actions';
import type { ContainerRow } from './containers-manager';
import type { FileNoteItem } from './notes-thread';
import type { TimelineEvent } from './timeline-feed';
import type { ChecklistRowItem, OtherDocumentItem } from '@/components/documents/document-list';
import type { DocTypeOption } from '@/components/documents/add-document-dialog';
import type { VersionInfo } from '@/components/documents/versions-popover';
import type { FileAuthorisationItem } from '@/components/authorisations/file-authorisations-list';
import type {
  AuthorisationClientOption,
  AuthorisationFileOption,
} from '@/components/authorisations/authorisation-sheet';
import type { DeboursItem } from '@/lib/domain/debours';

export type ShippingFileDetail = Database['public']['Tables']['shipping_files']['Row'] & {
  client_name: string;
  client_nif?: string | null;
  client_phone?: string | null;
  client_legal_form?: string | null;
  client_trade_register_no?: string | null;
  client_nis?: string | null;
  client_tax_article?: string | null;
  client_address?: string | null;
  client_city?: string | null;
  client_wilaya?: string | null;
  assignee_name?: string | null;
  creator_name?: string | null;
  product_family_name?: string | null;
  lodged_by_name?: string | null;
  firm_licence_reference?: string | null;
  firm_address?: string | null;
  firm_city?: string | null;
  firm_phone?: string | null;
};

export type DeadlineItem = Database['public']['Views']['file_deadlines']['Row'];

export interface FileDetailViewProps {
  file: ShippingFileDetail;
  deadlines: DeadlineItem[];
  containers: ContainerRow[];
  debours?: DeboursItem[];
  notes: FileNoteItem[];
  timelineEvents: TimelineEvent[];
  assignees: AssigneeOption[];
  firmName?: string | null;
  canUpdate: boolean;
  canChangeStage: boolean;
  canAssign: boolean;
  canClose: boolean;
  canCancel: boolean;
  canSign: boolean;
  canPrepareDeclarations?: boolean;
  canSignDeclarations?: boolean;
  badRequiredRule?: boolean;
  badRequiredFrom?: string | null;
  undeclaredMayPrepare?: boolean;
  checklist?: ChecklistRowItem[];
  otherDocuments?: OtherDocumentItem[];
  documentTypes?: DocTypeOption[];
  allVersionsByDocId?: Record<string, VersionInfo[]>;
  canUploadDocs?: boolean;
  canVerifyDocs?: boolean;
  canDeleteDocs?: boolean;
  canReadDocs?: boolean;
  authorisations?: FileAuthorisationItem[];
  clientsList?: AuthorisationClientOption[];
  clientOpenFiles?: AuthorisationFileOption[];
  authDocTypeId?: string;
  warningDays?: number;
  canWriteAuthorisations?: boolean;
  canReadAudit?: boolean;
}
