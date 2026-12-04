'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { RejectDialog } from './reject-dialog';
import { FileDropzone } from './file-dropzone';
import { DocumentsQueueToolbar } from './documents-queue-toolbar';
import { QueueToVerifyTable } from './queue-to-verify-table';
import { QueueRejectedTable } from './queue-rejected-table';
import { QueueMissingTable } from './queue-missing-table';
import { verifyDocumentAction } from '@/app/(app)/documents/actions';
import { resolveLocale } from '@/lib/i18n/locale';
import type {
  FilterOption,
  QueueMissingItem,
  QueueRejectedItem,
  QueueToVerifyItem,
  UploadModalState,
} from './documents-queue-types';

export type {
  QueueToVerifyItem,
  QueueRejectedItem,
  QueueMissingItem,
} from './documents-queue-types';

interface DocumentsQueueViewProps {
  firmId: string;
  activeTab: 'to_verify' | 'rejected' | 'missing';
  toVerifyList: QueueToVerifyItem[];
  rejectedList: QueueRejectedItem[];
  missingList: QueueMissingItem[];
  clients: FilterOption[];
  documentTypes: FilterOption[];
  assignees: FilterOption[];
  canVerify: boolean;
  canUpload: boolean;
}

export function DocumentsQueueView({
  firmId,
  activeTab,
  toVerifyList,
  rejectedList,
  missingList,
  clients,
  documentTypes,
  assignees,
  canVerify,
  canUpload,
}: DocumentsQueueViewProps) {
  const t = useTranslations('documents.queue');
  const locale = resolveLocale(useLocale());
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [searchQuery, setSearchQuery] = React.useState(searchParams.get('q') || '');
  const [clientFilter, setClientFilter] = React.useState(searchParams.get('client') || 'all');
  const [typeFilter, setTypeFilter] = React.useState(searchParams.get('type') || 'all');
  const [assigneeFilter, setAssigneeFilter] = React.useState(
    searchParams.get('assignee') || 'all',
  );
  const [rejectModal, setRejectModal] = React.useState<{
    open: boolean;
    versionId: string | null;
    documentTitle: string;
  }>({ open: false, versionId: null, documentTitle: '' });
  const [uploadModal, setUploadModal] = React.useState<UploadModalState | null>(null);
  const [verifyingId, setVerifyingId] = React.useState<string | null>(null);

  const updateUrl = (updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, val]) => {
      if (!val || val === 'all') params.delete(key);
      else params.set(key, val);
    });
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleVerify = async (versionId: string) => {
    setVerifyingId(versionId);
    await verifyDocumentAction(versionId, pathname);
    setVerifyingId(null);
    router.refresh();
  };

  const filterItem = (item: {
    client_id: string;
    document_type_id: string;
    client_name: string;
    document_type_name: string;
    file_number?: string | null;
    assigned_to?: string | null;
  }) => {
    if (clientFilter !== 'all' && item.client_id !== clientFilter) return false;
    if (typeFilter !== 'all' && item.document_type_id !== typeFilter) return false;
    if (assigneeFilter !== 'all' && item.assigned_to !== assigneeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchClient = item.client_name.toLowerCase().includes(q);
      const matchType = item.document_type_name.toLowerCase().includes(q);
      const matchFile = item.file_number?.toLowerCase().includes(q);
      if (!matchClient && !matchType && !matchFile) return false;
    }
    return true;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground">{t('title')}</h1>
          <p className="text-xs text-muted-foreground">{t('subtitle')}</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(val) => updateUrl({ tab: val })} className="w-full">
        <DocumentsQueueToolbar
          activeTab={activeTab}
          toVerifyCount={toVerifyList.length}
          rejectedCount={rejectedList.length}
          missingCount={missingList.length}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          onSearchSubmit={(e) => {
            e.preventDefault();
            updateUrl({ q: searchQuery });
          }}
          clientFilter={clientFilter}
          onClientFilterChange={(val) => {
            setClientFilter(val);
            updateUrl({ client: val });
          }}
          typeFilter={typeFilter}
          onTypeFilterChange={(val) => {
            setTypeFilter(val);
            updateUrl({ type: val });
          }}
          assigneeFilter={assigneeFilter}
          onAssigneeFilterChange={(val) => {
            setAssigneeFilter(val);
            updateUrl({ assignee: val });
          }}
          clients={clients}
          documentTypes={documentTypes}
          assignees={assignees}
        />

        <TabsContent value="to_verify" className="pt-2">
          <QueueToVerifyTable
            items={toVerifyList.filter(filterItem)}
            locale={locale}
            canVerify={canVerify}
            verifyingId={verifyingId}
            onVerify={handleVerify}
            onReject={(versionId, documentTitle) =>
              setRejectModal({ open: true, versionId, documentTitle })
            }
          />
        </TabsContent>

        <TabsContent value="rejected" className="pt-2">
          <QueueRejectedTable
            items={rejectedList.filter(filterItem)}
            locale={locale}
            canUpload={canUpload}
            onUpload={setUploadModal}
          />
        </TabsContent>

        <TabsContent value="missing" className="pt-2">
          <QueueMissingTable
            items={missingList.filter(filterItem)}
            canUpload={canUpload}
            onUpload={setUploadModal}
          />
        </TabsContent>
      </Tabs>

      <RejectDialog
        open={rejectModal.open}
        onOpenChange={(open) => setRejectModal((prev) => ({ ...prev, open }))}
        versionId={rejectModal.versionId}
        documentTitle={rejectModal.documentTitle}
        contextPath={pathname}
        onSuccess={() => router.refresh()}
      />

      {uploadModal && (
        <Dialog
          open={uploadModal.open}
          onOpenChange={(open) => {
            if (!open) setUploadModal(null);
          }}
        >
          <DialogContent className="sm:max-w-[480px]">
            <DialogHeader>
              <DialogTitle>{t('uploadDialog.title', { name: uploadModal.title })}</DialogTitle>
            </DialogHeader>
            <div className="pt-2">
              <FileDropzone
                firmId={firmId}
                clientId={uploadModal.clientId}
                fileId={uploadModal.fileId}
                documentTypeId={uploadModal.documentTypeId}
                documentId={uploadModal.documentId}
                multiple={false}
                onSuccess={() => {
                  setUploadModal(null);
                  router.refresh();
                }}
              />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
