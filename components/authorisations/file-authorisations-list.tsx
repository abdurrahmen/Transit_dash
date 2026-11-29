'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, usePathname } from 'next/navigation';
import {
  Plus,
  MoreHorizontal,
  CheckCircle2,
  XCircle,
  FileText,
  Trash2,
  Edit,
  Send,
  Building2,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { formatDate } from '@/lib/format';
import { calculateDaysLeft, calculateSeverity } from '@/lib/deadlines';
import { DeadlineChip } from '@/components/files/deadline-chip';
import { getAuthorisationKindLabel } from '@/lib/domain/authorisation-kinds';
import {
  AuthorisationSheet,
  type AuthorisationClientOption,
  type AuthorisationFileOption,
  type AuthorisationDetail,
} from './authorisation-sheet';
import {
  deleteAuthorisationAction,
  markAuthorisationRequestedAction,
  markAuthorisationSingleWindowAction,
} from '@/app/(app)/authorisations/actions';
import { toast } from 'sonner';

export interface FileAuthorisationItem {
  id: string;
  firm_id: string;
  client_id: string;
  file_id: string | null;
  kind: string;
  issuing_body: string | null;
  reference: string | null;
  status: 'to_request' | 'requested' | 'obtained' | 'refused';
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

interface FileAuthorisationsListProps {
  firmId: string;
  clientId: string;
  fileId: string;
  fileStatus: string;
  authorisations: FileAuthorisationItem[];
  clients: AuthorisationClientOption[];
  files: AuthorisationFileOption[];
  documentTypeId?: string;
  warningDays: number;
  canWrite: boolean;
}

export function FileAuthorisationsList({
  firmId,
  clientId,
  fileId,
  fileStatus,
  authorisations,
  clients,
  files,
  documentTypeId,
  warningDays,
  canWrite,
}: FileAuthorisationsListProps) {
  const t = useTranslations('authorisations');
  const tCommon = useTranslations('common');
  const locale = useLocale() as 'fr' | 'ar';
  const router = useRouter();
  const pathname = usePathname();

  const isFileClosed = fileStatus !== 'open';
  const effectiveCanWrite = canWrite && !isFileClosed;

  // Sheet state
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [selectedAuth, setSelectedAuth] = React.useState<AuthorisationDetail | null>(null);
  const [sheetDefaultStatus, setSheetDefaultStatus] = React.useState<
    'to_request' | 'requested' | 'obtained' | 'refused' | undefined
  >(undefined);

  // Delete dialog state
  const [deleteModal, setDeleteModal] = React.useState<{
    open: boolean;
    id: string | null;
    kind: string;
  }>({ open: false, id: null, kind: '' });
  const [deleteLoading, setDeleteLoading] = React.useState(false);

  const openNewSheet = () => {
    setSelectedAuth(null);
    setSheetDefaultStatus(undefined);
    setSheetOpen(true);
  };

  const openEditSheet = (
    item: FileAuthorisationItem,
    presetStatus?: 'to_request' | 'requested' | 'obtained' | 'refused'
  ) => {
    setSelectedAuth(item);
    setSheetDefaultStatus(presetStatus);
    setSheetOpen(true);
  };

  const handleMarkRequested = async (id: string, kindLabel: string) => {
    const res = await markAuthorisationRequestedAction(id, pathname);
    if (res.success) {
      toast.success(t('toasts.markedRequested', { kind: kindLabel }));
      router.refresh();
    } else {
      toast.error(res.error || tCommon('error'));
    }
  };

  const handleMarkSingleWindow = async (id: string, kindLabel: string) => {
    const res = await markAuthorisationSingleWindowAction(id, pathname);
    if (res.success) {
      toast.success(t('toasts.markedSingleWindow', { kind: kindLabel }));
      router.refresh();
    } else {
      toast.error(res.error || tCommon('error'));
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.id) return;
    setDeleteLoading(true);
    const res = await deleteAuthorisationAction(deleteModal.id, pathname);
    setDeleteLoading(false);
    setDeleteModal({ open: false, id: null, kind: '' });
    if (res.success) {
      toast.success(t('toasts.deleted'));
      router.refresh();
    } else {
      toast.error(res.error || tCommon('error'));
    }
  };

  const getStatusBadge = (item: FileAuthorisationItem) => {
    const isObtained = item.status === 'obtained';
    let expirySeverity: 'overdue' | 'soon' | 'ok' = 'ok';
    let daysLeft = 0;

    if (isObtained && item.expires_on) {
      daysLeft = calculateDaysLeft(item.expires_on);
      expirySeverity = calculateSeverity(daysLeft, warningDays);
    }

    switch (item.status) {
      case 'obtained':
        return (
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge
              variant="outline"
              className="bg-success-subtle text-success-subtle-foreground border-success/30 gap-1 text-[11px]"
            >
              <CheckCircle2 className="size-3 text-success" />
              <span>{t('status.obtained')}</span>
            </Badge>
            {item.expires_on && expirySeverity === 'overdue' && (
              <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                {t('status.expiredBadge')}
              </Badge>
            )}
            {item.expires_on && expirySeverity === 'soon' && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 border-warning/40">
                {t('status.expiringSoonBadge')}
              </Badge>
            )}
          </div>
        );
      case 'requested':
        return (
          <Badge
            variant="outline"
            className="bg-primary/10 text-primary border-primary/30 gap-1 text-[11px]"
          >
            <span>{t('status.requested')}</span>
          </Badge>
        );
      case 'refused':
        return (
          <Badge
            variant="outline"
            className="bg-destructive-subtle text-destructive-subtle-foreground border-destructive/30 gap-1 text-[11px]"
          >
            <XCircle className="size-3 text-destructive" />
            <span>{t('status.refused')}</span>
          </Badge>
        );
      case 'to_request':
      default:
        return (
          <Badge variant="outline" className="text-muted-foreground border-border text-[11px]">
            <span>{t('status.to_request')}</span>
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Header and Add Button */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            <ShieldCheck className="size-4 text-primary" />
            <span>{t('fileList.title')}</span>
          </h3>
          <p className="text-xs text-muted-foreground">
            {t('fileList.subtitle')}
          </p>
        </div>

        {effectiveCanWrite && (
          <Button
            onClick={openNewSheet}
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 text-xs"
          >
            <Plus className="size-3.5" />
            <span>{t('actions.newAuthorisation')}</span>
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="border rounded-lg bg-card overflow-hidden">
        {authorisations.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            <p>{t('fileList.noAuthorisations')}</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="text-xs">
                <TableHead className="font-semibold text-start">{t('columns.kind')}</TableHead>
                <TableHead className="font-semibold text-start">{t('columns.reference')}</TableHead>
                <TableHead className="font-semibold text-start">{t('columns.status')}</TableHead>
                <TableHead className="font-semibold text-start">{t('columns.requestedOn')}</TableHead>
                <TableHead className="font-semibold text-start">{t('columns.expiresOn')}</TableHead>
                <TableHead className="font-semibold text-start">{t('columns.singleWindow')}</TableHead>
                <TableHead className="font-semibold text-end">{t('columns.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="text-xs">
              {authorisations.map((row) => {
                const kindLabel = getAuthorisationKindLabel(row.kind, locale);
                const daysLeft = row.expires_on ? calculateDaysLeft(row.expires_on) : 0;
                const severity = row.expires_on
                  ? calculateSeverity(daysLeft, warningDays)
                  : ('ok' as const);

                return (
                  <TableRow key={row.id}>
                    {/* 1. Kind */}
                    <TableCell className="font-semibold text-start">
                      <span className="text-foreground">{kindLabel}</span>
                    </TableCell>

                    {/* 2. Reference & Body */}
                    <TableCell className="text-start">
                      <div className="space-y-0.5">
                        {row.reference && (
                          <span className="font-mono text-foreground block font-medium">
                            {row.reference}
                          </span>
                        )}
                        {row.issuing_body ? (
                          <span className="text-[11px] text-muted-foreground block truncate max-w-xs">
                            {row.issuing_body}
                          </span>
                        ) : (
                          !row.reference && <span className="text-muted-foreground">—</span>
                        )}
                      </div>
                    </TableCell>

                    {/* 3. Status */}
                    <TableCell className="text-start">{getStatusBadge(row)}</TableCell>

                    {/* 4. Requested On */}
                    <TableCell className="text-start">
                      {row.requested_on ? (
                        <span className="font-mono text-muted-foreground">
                          {formatDate(row.requested_on, 'short', locale)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>

                    {/* 5. Expires On (DeadlineChip) */}
                    <TableCell className="text-start">
                      {row.status === 'obtained' && row.expires_on ? (
                        <DeadlineChip
                          kind="authorisation_expires"
                          dueOn={row.expires_on}
                          daysLeft={daysLeft}
                          severity={severity}
                          showIcon={true}
                        />
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>

                    {/* 6. Single Window */}
                    <TableCell className="text-start">
                      {row.single_window_entered_on ? (
                        <span className="font-mono text-foreground font-medium">
                          {formatDate(row.single_window_entered_on, 'short', locale)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground italic text-[11px]">
                          {t('singleWindowNotEntered')}
                        </span>
                      )}
                    </TableCell>

                    {/* 7. Actions */}
                    <TableCell className="text-end">
                      <div className="flex items-center justify-end gap-1">
                        {row.document?.current_version_id && (
                          <a
                            href={`/documents/${row.document.current_version_id}/download`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-md text-primary hover:bg-primary/10 transition-colors"
                            title={t('sheet.attachedScanName')}
                          >
                            <FileText className="size-4" />
                          </a>
                        )}

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreHorizontal className="size-4" />
                              <span className="sr-only">{tCommon('more')}</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="text-xs w-48">
                            {effectiveCanWrite && row.status === 'to_request' && (
                              <DropdownMenuItem
                                onClick={() => handleMarkRequested(row.id, kindLabel)}
                                className="gap-2 cursor-pointer"
                              >
                                <Send className="size-3.5 text-primary" />
                                <span>{t('actions.markRequested')}</span>
                              </DropdownMenuItem>
                            )}

                            {effectiveCanWrite && !row.single_window_entered_on && (
                              <DropdownMenuItem
                                onClick={() => handleMarkSingleWindow(row.id, kindLabel)}
                                className="gap-2 cursor-pointer"
                              >
                                <Building2 className="size-3.5 text-primary" />
                                <span>{t('actions.markSingleWindow')}</span>
                              </DropdownMenuItem>
                            )}

                            {effectiveCanWrite && row.status !== 'obtained' && (
                              <DropdownMenuItem
                                onClick={() => openEditSheet(row, 'obtained')}
                                className="gap-2 cursor-pointer"
                              >
                                <CheckCircle2 className="size-3.5 text-success" />
                                <span>{t('actions.markObtained')}</span>
                              </DropdownMenuItem>
                            )}

                            {effectiveCanWrite && row.status !== 'refused' && (
                              <DropdownMenuItem
                                onClick={() => openEditSheet(row, 'refused')}
                                className="gap-2 cursor-pointer"
                              >
                                <XCircle className="size-3.5 text-destructive" />
                                <span>{t('actions.markRefused')}</span>
                              </DropdownMenuItem>
                            )}

                            <DropdownMenuSeparator />

                            {effectiveCanWrite && (
                              <DropdownMenuItem
                                onClick={() => openEditSheet(row)}
                                className="gap-2 cursor-pointer"
                              >
                                <Edit className="size-3.5" />
                                <span>{tCommon('edit')}</span>
                              </DropdownMenuItem>
                            )}

                            {effectiveCanWrite && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() =>
                                    setDeleteModal({
                                      open: true,
                                      id: row.id,
                                      kind: kindLabel,
                                    })
                                  }
                                  className="text-destructive focus:text-destructive gap-2 cursor-pointer"
                                >
                                  <Trash2 className="size-3.5" />
                                  <span>{tCommon('delete')}</span>
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Slide-over Sheet */}
      <AuthorisationSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        firmId={firmId}
        defaultClientId={clientId}
        defaultFileId={fileId}
        authorisation={selectedAuth}
        defaultStatus={sheetDefaultStatus}
        clients={clients}
        files={files}
        documentTypeId={documentTypeId}
        canWrite={effectiveCanWrite}
        onSuccess={() => router.refresh()}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={deleteModal.open}
        onOpenChange={(open) => setDeleteModal((prev) => ({ ...prev, open }))}
        title={t('delete.title')}
        description={t('delete.description', { name: deleteModal.kind })}
        confirmLabel={tCommon('delete')}
        cancelLabel={tCommon('cancel')}
        onConfirm={handleDeleteConfirm}
        destructive
        loading={deleteLoading}
      />
    </div>
  );
}
