'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import {
  FileText,
  Upload,
  CheckCircle2,
  XCircle,
  ExternalLink,
  MoreHorizontal,
  Trash2,
  History,
  AlertTriangle,
  Plus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { RejectDialog } from './reject-dialog';
import { VersionsPopover, VersionInfo } from './versions-popover';
import { AddDocumentDialog, DocTypeOption } from './add-document-dialog';
import { FileDropzone } from './file-dropzone';
import { verifyDocumentAction, deleteDocumentAction } from '@/app/(app)/documents/actions';
import { formatDateTime } from '@/lib/format';
import { useRouter } from 'next/navigation';

export interface ChecklistRowItem {
  file_id?: string | null;
  document_type_id: string;
  document_id: string | null;
  status: 'missing' | 'pending' | 'verified' | 'rejected';
  document_type_name: string;
  document_type_scope: 'file' | 'client';
  document_type_sort: number;
  version_id?: string | null;
  version_no?: number | null;
  original_name?: string | null;
  size_bytes?: number | null;
  uploaded_at?: string | null;
  uploader_name?: string | null;
  rejected_reason?: string | null;
}

export interface OtherDocumentItem {
  id: string;
  client_id: string;
  file_id: string | null;
  document_type_id: string;
  document_type_name: string;
  title: string | null;
  current_version_id: string | null;
  version_no?: number | null;
  original_name?: string | null;
  size_bytes?: number | null;
  status: 'pending' | 'verified' | 'rejected';
  uploaded_at?: string | null;
  uploader_name?: string | null;
  rejected_reason?: string | null;
}

interface DocumentListProps {
  scope: 'file' | 'client';
  firmId: string;
  clientId: string;
  fileId?: string | null;
  fileStatus?: 'open' | 'closed' | 'cancelled' | null;
  checklist: ChecklistRowItem[];
  otherDocuments: OtherDocumentItem[];
  documentTypes: DocTypeOption[];
  allVersionsByDocId?: Record<string, VersionInfo[]>;
  canUpload: boolean;
  canVerify: boolean;
  canDelete: boolean;
  canRead: boolean;
  contextPath: string;
}

export function DocumentList({
  scope,
  firmId,
  clientId,
  fileId,
  fileStatus,
  checklist,
  otherDocuments,
  documentTypes,
  allVersionsByDocId = {},
  canUpload,
  canVerify,
  canDelete,
  canRead,
  contextPath,
}: DocumentListProps) {
  const t = useTranslations('documents');
  const tStatus = useTranslations('documents.status');
  const tCommon = useTranslations('common');
  const locale = useLocale() as 'fr' | 'ar';
  const router = useRouter();

  // Closed files lock all mutations (uploads, verifications, deletions)
  const isFileClosed = scope === 'file' && fileStatus !== 'open';
  const effectiveCanUpload = canUpload && !isFileClosed;
  const effectiveCanVerify = canVerify && !isFileClosed;
  const effectiveCanDelete = canDelete && !isFileClosed;

  // Modals state
  const [rejectModal, setRejectModal] = React.useState<{
    open: boolean;
    versionId: string | null;
    documentTitle: string;
  }>({ open: false, versionId: null, documentTitle: '' });

  const [deleteModal, setDeleteModal] = React.useState<{
    open: boolean;
    documentId: string | null;
    documentTitle: string;
  }>({ open: false, documentId: null, documentTitle: '' });

  const [activeUploadRow, setActiveUploadRow] = React.useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = React.useState(false);
  const [reverifyWarningOpen, setReverifyWarningOpen] = React.useState<string | null>(null);
  const [verifyingVersionId, setVerifyingVersionId] = React.useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = React.useState(false);

  // Verification handler
  const handleVerify = async (versionId: string) => {
    setVerifyingVersionId(versionId);
    await verifyDocumentAction(versionId, contextPath);
    setVerifyingVersionId(null);
    router.refresh();
  };

  // Delete handler
  const handleDeleteConfirm = async () => {
    if (!deleteModal.documentId) return;
    setDeleteLoading(true);
    await deleteDocumentAction(deleteModal.documentId, contextPath);
    setDeleteLoading(false);
    setDeleteModal({ open: false, documentId: null, documentTitle: '' });
    router.refresh();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'verified':
        return (
          <Badge variant="outline" className="bg-success-subtle text-success-subtle-foreground border-success/30 gap-1 text-[11px]">
            <CheckCircle2 className="size-3 text-success" />
            <span>{tStatus('verified')}</span>
          </Badge>
        );
      case 'rejected':
        return (
          <Badge variant="outline" className="bg-destructive-subtle text-destructive-subtle-foreground border-destructive/30 gap-1 text-[11px]">
            <XCircle className="size-3 text-destructive" />
            <span>{tStatus('rejected')}</span>
          </Badge>
        );
      case 'pending':
        return (
          <Badge variant="outline" className="bg-warning-subtle text-warning-subtle-foreground border-warning/30 gap-1 text-[11px]">
            <span>{tStatus('pending')}</span>
          </Badge>
        );
      case 'missing':
      default:
        return (
          <Badge variant="outline" className="text-muted-foreground border-border text-[11px]">
            <span>{tStatus('missing')}</span>
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Closed File Banner */}
      {isFileClosed && (
        <div className="p-3 bg-muted/50 border rounded-lg flex items-center gap-2 text-xs text-muted-foreground">
          <AlertTriangle className="size-4 text-warning shrink-0" />
          <span>{t('fileClosedNotice')}</span>
        </div>
      )}

      {/* 1. Checklist Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              {scope === 'file' ? t('checklistTitle') : t('clientDocumentsTitle')}
            </h3>
            <p className="text-xs text-muted-foreground">
              {scope === 'file' ? t('checklistSubtitle') : t('clientDocumentsSubtitle')}
            </p>
          </div>
        </div>

        <div className="border rounded-lg bg-card overflow-hidden divide-y divide-border">
          {checklist.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              {t('noChecklistItems')}
            </div>
          ) : (
            checklist.map((row) => {
              const isClientScoped = row.document_type_scope === 'client';
              const versions = (row.document_id && allVersionsByDocId[row.document_id]) || [];
              const isUploadOpen = activeUploadRow === row.document_type_id;

              return (
                <div key={row.document_type_id} className="p-3.5 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    {/* Document Type & Scope Tag */}
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-foreground">
                          {row.document_type_name}
                        </span>
                        {isClientScoped && (
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                            {t('clientDocumentTag')}
                          </Badge>
                        )}
                        {getStatusBadge(row.status)}
                      </div>

                      {/* Current Version Details if uploaded */}
                      {row.version_id && (
                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground flex-wrap">
                          <span className="font-medium text-foreground">
                            {row.original_name}
                          </span>
                          <span>•</span>
                          <span>v{row.version_no || 1}</span>
                          <span>•</span>
                          <span>{((row.size_bytes || 0) / 1024 / 1024).toFixed(1)} Mo</span>
                          <span>•</span>
                          <span>
                            {row.uploader_name} ({formatDateTime(row.uploaded_at || '', locale)})
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      {/* Open Action */}
                      {canRead && row.version_id && (
                        <a
                          href={`/documents/${row.version_id}/download`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-md text-primary hover:bg-primary/10 transition-colors font-medium"
                        >
                          <span>{t('actions.open')}</span>
                          <ExternalLink className="size-3 opacity-70" />
                        </a>
                      )}

                      {/* Missing Status: Upload button */}
                      {row.status === 'missing' && effectiveCanUpload && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setActiveUploadRow(isUploadOpen ? null : row.document_type_id)}
                          className="h-8 text-xs gap-1.5 border-dashed"
                        >
                          <Upload className="size-3.5" />
                          <span>{t('actions.upload')}</span>
                        </Button>
                      )}

                      {/* Pending Status: Verify & Reject buttons */}
                      {row.status === 'pending' && effectiveCanVerify && row.version_id && (
                        <>
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => handleVerify(row.version_id!)}
                            disabled={verifyingVersionId === row.version_id}
                            className="h-8 text-xs gap-1"
                          >
                            <CheckCircle2 className="size-3.5" />
                            <span>{t('actions.verify')}</span>
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() =>
                              setRejectModal({
                                open: true,
                                versionId: row.version_id!,
                                documentTitle: row.document_type_name,
                              })
                            }
                            className="h-8 text-xs gap-1"
                          >
                            <XCircle className="size-3.5" />
                            <span>{t('actions.reject')}</span>
                          </Button>
                        </>
                      )}

                      {/* Upload a new version */}
                      {row.status !== 'missing' && effectiveCanUpload && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (row.status === 'verified') {
                              setReverifyWarningOpen(row.document_type_id);
                            } else {
                              setActiveUploadRow(isUploadOpen ? null : row.document_type_id);
                            }
                          }}
                          className="h-8 text-xs gap-1 text-muted-foreground hover:text-foreground"
                        >
                          <Upload className="size-3.5" />
                          <span>{t('actions.newVersion')}</span>
                        </Button>
                      )}

                      {/* Row Menu: Versions & Delete */}
                      {(versions.length > 0 || (effectiveCanDelete && row.document_id)) && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreHorizontal className="size-4" />
                              <span className="sr-only">{tCommon('more')}</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="text-xs">
                            {versions.length > 0 && (
                              <VersionsPopover
                                versions={versions}
                                trigger={
                                  <div className="flex items-center gap-2 px-2 py-1.5 cursor-pointer hover:bg-muted rounded-sm w-full">
                                    <History className="size-3.5 text-muted-foreground" />
                                    <span>{t('actions.versions')}</span>
                                  </div>
                                }
                              />
                            )}
                            {effectiveCanDelete && row.document_id && (
                              <DropdownMenuItem
                                onClick={() =>
                                  setDeleteModal({
                                    open: true,
                                    documentId: row.document_id,
                                    documentTitle: row.document_type_name,
                                  })
                                }
                                className="text-destructive focus:text-destructive gap-2 cursor-pointer"
                              >
                                <Trash2 className="size-3.5" />
                                <span>{tCommon('delete')}</span>
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>

                  {/* Destructive alert banner for rejected documents */}
                  {row.status === 'rejected' && row.rejected_reason && (
                    <div className="p-2.5 bg-destructive-subtle border border-destructive/20 rounded-md text-xs text-destructive-subtle-foreground flex items-start gap-2">
                      <XCircle className="size-4 text-destructive shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold">{t('rejectionReason')}: </span>
                        <span>{row.rejected_reason}</span>
                      </div>
                    </div>
                  )}

                  {/* Inline Dropzone when expanded */}
                  {isUploadOpen && effectiveCanUpload && (
                    <div className="pt-2 border-t border-dashed">
                      <FileDropzone
                        compact
                        firmId={firmId}
                        clientId={clientId}
                        fileId={isClientScoped ? null : fileId}
                        documentTypeId={row.document_type_id}
                        documentId={row.document_id}
                        onSuccess={() => {
                          setActiveUploadRow(null);
                          router.refresh();
                        }}
                      />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 2. Other Documents Section */}
      <div className="space-y-3 pt-4 border-t">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              {t('otherDocumentsTitle')}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t('otherDocumentsSubtitle')}
            </p>
          </div>

          {effectiveCanUpload && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAddModalOpen(true)}
              className="h-8 text-xs gap-1.5"
            >
              <Plus className="size-3.5" />
              <span>{t('actions.addDocument')}</span>
            </Button>
          )}
        </div>

        {otherDocuments.length === 0 ? (
          <div className="border border-dashed rounded-lg p-6 text-center text-xs text-muted-foreground bg-muted/20">
            {t('noOtherDocuments')}
          </div>
        ) : (
          <div className="border rounded-lg bg-card overflow-hidden divide-y divide-border">
            {otherDocuments.map((doc) => {
              const versions = allVersionsByDocId[doc.id] || [];

              return (
                <div key={doc.id} className="p-3.5 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <FileText className="size-4 text-muted-foreground shrink-0" />
                        <span className="text-xs font-semibold text-foreground">
                          {doc.title || doc.document_type_name}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          ({doc.document_type_name})
                        </span>
                        {getStatusBadge(doc.status)}
                      </div>

                      {doc.current_version_id && (
                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground flex-wrap">
                          <span>{doc.original_name}</span>
                          <span>•</span>
                          <span>v{doc.version_no || 1}</span>
                          <span>•</span>
                          <span>{((doc.size_bytes || 0) / 1024 / 1024).toFixed(1)} Mo</span>
                          <span>•</span>
                          <span>
                            {doc.uploader_name} ({formatDateTime(doc.uploaded_at || '', locale)})
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      {canRead && doc.current_version_id && (
                        <a
                          href={`/documents/${doc.current_version_id}/download`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-md text-primary hover:bg-primary/10 transition-colors font-medium"
                        >
                          <span>{t('actions.open')}</span>
                          <ExternalLink className="size-3 opacity-70" />
                        </a>
                      )}

                      {doc.status === 'pending' && effectiveCanVerify && doc.current_version_id && (
                        <>
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => handleVerify(doc.current_version_id!)}
                            disabled={verifyingVersionId === doc.current_version_id}
                            className="h-8 text-xs gap-1"
                          >
                            <CheckCircle2 className="size-3.5" />
                            <span>{t('actions.verify')}</span>
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() =>
                              setRejectModal({
                                open: true,
                                versionId: doc.current_version_id!,
                                documentTitle: doc.title || doc.document_type_name,
                              })
                            }
                            className="h-8 text-xs gap-1"
                          >
                            <XCircle className="size-3.5" />
                            <span>{t('actions.reject')}</span>
                          </Button>
                        </>
                      )}

                      {/* Menu */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreHorizontal className="size-4" />
                            <span className="sr-only">{tCommon('more')}</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="text-xs">
                          {versions.length > 0 && (
                            <VersionsPopover
                              versions={versions}
                              trigger={
                                <div className="flex items-center gap-2 px-2 py-1.5 cursor-pointer hover:bg-muted rounded-sm w-full">
                                  <History className="size-3.5 text-muted-foreground" />
                                  <span>{t('actions.versions')}</span>
                                </div>
                              }
                            />
                          )}
                          {effectiveCanDelete && (
                            <DropdownMenuItem
                              onClick={() =>
                                setDeleteModal({
                                  open: true,
                                  documentId: doc.id,
                                  documentTitle: doc.title || doc.document_type_name,
                                })
                              }
                              className="text-destructive focus:text-destructive gap-2 cursor-pointer"
                            >
                              <Trash2 className="size-3.5" />
                              <span>{tCommon('delete')}</span>
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>

                  {doc.status === 'rejected' && doc.rejected_reason && (
                    <div className="p-2.5 bg-destructive-subtle border border-destructive/20 rounded-md text-xs text-destructive-subtle-foreground flex items-start gap-2">
                      <XCircle className="size-4 text-destructive shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold">{t('rejectionReason')}: </span>
                        <span>{doc.rejected_reason}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reject Modal */}
      <RejectDialog
        open={rejectModal.open}
        onOpenChange={(open) => setRejectModal((prev) => ({ ...prev, open }))}
        versionId={rejectModal.versionId}
        documentTitle={rejectModal.documentTitle}
        contextPath={contextPath}
        onSuccess={() => router.refresh()}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={deleteModal.open}
        onOpenChange={(open) => setDeleteModal((prev) => ({ ...prev, open }))}
        title={t('delete.title')}
        description={t('delete.description')}
        confirmLabel={tCommon('delete')}
        cancelLabel={tCommon('cancel')}
        onConfirm={handleDeleteConfirm}
        destructive
        loading={deleteLoading}
      />

      {/* Re-verify Warning Dialog when uploading over a verified document */}
      <ConfirmDialog
        open={!!reverifyWarningOpen}
        onOpenChange={(open) => {
          if (!open) setReverifyWarningOpen(null);
        }}
        title={t('reverifyWarning.title')}
        description={t('reverifyWarning.description')}
        confirmLabel={t('reverifyWarning.proceed')}
        cancelLabel={tCommon('cancel')}
        onConfirm={() => {
          if (reverifyWarningOpen) {
            setActiveUploadRow(reverifyWarningOpen);
            setReverifyWarningOpen(null);
          }
        }}
      />

      {/* Add Document Dialog */}
      <AddDocumentDialog
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        firmId={firmId}
        clientId={clientId}
        fileId={scope === 'file' ? fileId : null}
        documentTypes={documentTypes}
        onSuccess={() => {
          setAddModalOpen(false);
          router.refresh();
        }}
      />
    </div>
  );
}
