'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import {
  FileCheck,
  XCircle,
  AlertCircle,
  Search,
  ExternalLink,
  CheckCircle2,
  Upload,
  User,
  Clock,
} from 'lucide-react';
import Link from 'next/link';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { RejectDialog } from './reject-dialog';
import { FileDropzone } from './file-dropzone';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { verifyDocumentAction } from '@/app/(app)/documents/actions';
import { formatDateTime } from '@/lib/format';
import { formatDistanceToNow } from 'date-fns';
import { fr, arDZ } from 'date-fns/locale';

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

interface FilterOption {
  id: string;
  name: string;
}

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
  const locale = useLocale() as 'fr' | 'ar';
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Search and Filters
  const [searchQuery, setSearchQuery] = React.useState(searchParams.get('q') || '');
  const [clientFilter, setClientFilter] = React.useState(searchParams.get('client') || 'all');
  const [typeFilter, setTypeFilter] = React.useState(searchParams.get('type') || 'all');
  const [assigneeFilter, setAssigneeFilter] = React.useState(searchParams.get('assignee') || 'all');

  // Modals state
  const [rejectModal, setRejectModal] = React.useState<{
    open: boolean;
    versionId: string | null;
    documentTitle: string;
  }>({ open: false, versionId: null, documentTitle: '' });

  const [uploadModal, setUploadModal] = React.useState<{
    open: boolean;
    clientId: string;
    fileId?: string | null;
    documentTypeId: string;
    documentId?: string | null;
    title: string;
  } | null>(null);

  const [verifyingId, setVerifyingId] = React.useState<string | null>(null);

  const updateUrl = (updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, val]) => {
      if (!val || val === 'all') {
        params.delete(key);
      } else {
        params.set(key, val);
      }
    });
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleTabChange = (val: string) => {
    updateUrl({ tab: val });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateUrl({ q: searchQuery });
  };

  const handleVerify = async (versionId: string) => {
    setVerifyingId(versionId);
    await verifyDocumentAction(versionId, pathname);
    setVerifyingId(null);
    router.refresh();
  };

  const getRelativeTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return formatDistanceToNow(date, {
        addSuffix: true,
        locale: locale === 'ar' ? arDZ : fr,
      });
    } catch {
      return isoString;
    }
  };

  // Filter client-side based on current toolbar values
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

  const filteredToVerify = toVerifyList.filter(filterItem);
  const filteredRejected = rejectedList.filter(filterItem);
  const filteredMissing = missingList.filter(filterItem);

  return (
    <div className="space-y-6">
      {/* Header and Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground">{t('title')}</h1>
          <p className="text-xs text-muted-foreground">{t('subtitle')}</p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b">
          <TabsList className="bg-muted/60 p-1">
            <TabsTrigger value="to_verify" className="gap-2 text-xs">
              <FileCheck className="size-3.5" />
              <span>{t('tabs.toVerify')}</span>
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 min-w-4">
                {toVerifyList.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="rejected" className="gap-2 text-xs">
              <XCircle className="size-3.5" />
              <span>{t('tabs.rejected')}</span>
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 min-w-4">
                {rejectedList.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="missing" className="gap-2 text-xs">
              <AlertCircle className="size-3.5" />
              <span>{t('tabs.missing')}</span>
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 min-w-4">
                {missingList.length}
              </Badge>
            </TabsTrigger>
          </TabsList>

          {/* Filters Bar */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Search */}
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="absolute start-2.5 top-2.5 size-3.5 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="h-8 ps-8 text-xs w-44 sm:w-56"
              />
            </form>

            {/* Client Filter */}
            <Select
              value={clientFilter}
              onValueChange={(val) => {
                setClientFilter(val);
                updateUrl({ client: val });
              }}
            >
              <SelectTrigger className="h-8 text-xs w-36">
                <SelectValue placeholder={t('filterClient')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('allClients')}</SelectItem>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Doc Type Filter */}
            <Select
              value={typeFilter}
              onValueChange={(val) => {
                setTypeFilter(val);
                updateUrl({ type: val });
              }}
            >
              <SelectTrigger className="h-8 text-xs w-36">
                <SelectValue placeholder={t('filterType')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('allTypes')}</SelectItem>
                {documentTypes.map((dt) => (
                  <SelectItem key={dt.id} value={dt.id}>
                    {dt.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Assignee Filter (Relevant for Missing tab) */}
            {activeTab === 'missing' && assignees.length > 0 && (
              <Select
                value={assigneeFilter}
                onValueChange={(val) => {
                  setAssigneeFilter(val);
                  updateUrl({ assignee: val });
                }}
              >
                <SelectTrigger className="h-8 text-xs w-36">
                  <SelectValue placeholder={t('filterAssignee')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('allAssignees')}</SelectItem>
                  {assignees.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        {/* Tab 1: To Verify */}
        <TabsContent value="to_verify" className="pt-2">
          <div className="border rounded-lg bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="text-xs">
                  <TableHead className="font-semibold text-start">{t('columns.fileOrClient')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.client')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.documentType')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.version')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.uploadedBy')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.uploadedAt')}</TableHead>
                  <TableHead className="font-semibold text-end">{t('columns.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs">
                {filteredToVerify.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      {t('noToVerify')}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredToVerify.map((row) => (
                    <TableRow key={row.version_id}>
                      <TableCell className="font-medium text-start">
                        {row.file_id ? (
                          <Link
                            href={`/files/${row.file_id}?tab=documents`}
                            className="text-primary hover:underline font-mono"
                          >
                            {row.file_number}
                          </Link>
                        ) : (
                          <Link
                            href={`/clients/${row.client_id}?tab=documents`}
                            className="text-primary hover:underline"
                          >
                            {row.client_name}
                          </Link>
                        )}
                      </TableCell>
                      <TableCell className="text-start">{row.client_name}</TableCell>
                      <TableCell className="text-start">
                        <div className="flex items-center gap-1.5">
                          <span>{row.document_type_name}</span>
                          {row.document_type_scope === 'client' && (
                            <Badge variant="secondary" className="text-[10px] px-1 py-0">
                              {t('clientBadge')}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-start">v{row.version_no}</TableCell>
                      <TableCell className="text-start">{row.uploader_name}</TableCell>
                      <TableCell className="text-start">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="cursor-help underline decoration-dotted text-muted-foreground">
                                {getRelativeTime(row.uploaded_at)}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent>
                              <span>{formatDateTime(row.uploaded_at, locale)}</span>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </TableCell>
                      <TableCell className="text-end">
                        <div className="flex items-center justify-end gap-1.5">
                          <a
                            href={`/documents/${row.version_id}/download`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded text-primary hover:bg-primary/10 transition-colors font-medium"
                          >
                            <span>{t('actions.open')}</span>
                            <ExternalLink className="size-3 opacity-70" />
                          </a>

                          {canVerify && (
                            <>
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => handleVerify(row.version_id)}
                                disabled={verifyingId === row.version_id}
                                className="h-7 text-xs px-2 gap-1"
                              >
                                <CheckCircle2 className="size-3" />
                                <span>{t('actions.verify')}</span>
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() =>
                                  setRejectModal({
                                    open: true,
                                    versionId: row.version_id,
                                    documentTitle: row.document_type_name,
                                  })
                                }
                                className="h-7 text-xs px-2 gap-1"
                              >
                                <XCircle className="size-3" />
                                <span>{t('actions.reject')}</span>
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Tab 2: Rejected */}
        <TabsContent value="rejected" className="pt-2">
          <div className="border rounded-lg bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="text-xs">
                  <TableHead className="font-semibold text-start">{t('columns.fileOrClient')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.documentType')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.reason')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.rejectedBy')}</TableHead>
                  <TableHead className="font-semibold text-end">{t('columns.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs">
                {filteredRejected.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      {t('noRejected')}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRejected.map((row) => (
                    <TableRow key={row.version_id}>
                      <TableCell className="font-medium text-start">
                        {row.file_id ? (
                          <Link
                            href={`/files/${row.file_id}?tab=documents`}
                            className="text-primary hover:underline font-mono"
                          >
                            {row.file_number}
                          </Link>
                        ) : (
                          <Link
                            href={`/clients/${row.client_id}?tab=documents`}
                            className="text-primary hover:underline"
                          >
                            {row.client_name}
                          </Link>
                        )}
                      </TableCell>
                      <TableCell className="text-start">
                        <div className="flex items-center gap-1.5">
                          <span>{row.document_type_name}</span>
                          <span className="text-muted-foreground font-mono">v{row.version_no}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-destructive font-medium max-w-xs truncate text-start">
                        {row.rejected_reason}
                      </TableCell>
                      <TableCell className="text-start">
                        <div className="space-y-0.5">
                          <div>{row.rejector_name || t('system')}</div>
                          {row.verified_at && (
                            <div className="text-[10px] text-muted-foreground">
                              {formatDateTime(row.verified_at, locale)}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-end">
                        <div className="flex items-center justify-end gap-1.5">
                          <a
                            href={`/documents/${row.version_id}/download`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded text-primary hover:bg-primary/10 transition-colors font-medium"
                          >
                            <span>{t('actions.open')}</span>
                            <ExternalLink className="size-3 opacity-70" />
                          </a>

                          {canUpload && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setUploadModal({
                                  open: true,
                                  clientId: row.client_id,
                                  fileId: row.file_id,
                                  documentTypeId: row.document_type_id,
                                  documentId: row.document_id,
                                  title: row.document_type_name,
                                })
                              }
                              className="h-7 text-xs px-2 gap-1 border-dashed"
                            >
                              <Upload className="size-3" />
                              <span>{t('actions.uploadNewVersion')}</span>
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Tab 3: Missing */}
        <TabsContent value="missing" className="pt-2">
          <div className="border rounded-lg bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="text-xs">
                  <TableHead className="font-semibold text-start">{t('columns.fileNumber')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.client')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.documentType')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.nextDeadline')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.assignedTo')}</TableHead>
                  <TableHead className="font-semibold text-end">{t('columns.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs">
                {filteredMissing.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      {t('noMissing')}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredMissing.map((row) => (
                    <TableRow key={`${row.file_id}-${row.document_type_id}`}>
                      <TableCell className="font-medium text-start">
                        <Link
                          href={`/files/${row.file_id}?tab=documents`}
                          className="text-primary hover:underline font-mono"
                        >
                          {row.file_number}
                        </Link>
                      </TableCell>
                      <TableCell className="text-start">{row.client_name}</TableCell>
                      <TableCell className="text-start">
                        <div className="flex items-center gap-1.5">
                          <span>{row.document_type_name}</span>
                          {row.document_type_scope === 'client' && (
                            <Badge variant="secondary" className="text-[10px] px-1 py-0">
                              {t('clientBadge')}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-start">
                        {row.next_deadline_on ? (
                          <div className="flex items-center gap-1.5">
                            <Clock className="size-3 text-muted-foreground" />
                            <span>{row.next_deadline_on}</span>
                            {row.severity && (
                              <Badge
                                variant={
                                  row.severity === 'overdue'
                                    ? 'destructive'
                                    : row.severity === 'soon'
                                    ? 'secondary'
                                    : 'outline'
                                }
                                className="text-[10px] px-1.5 py-0"
                              >
                                {row.severity}
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-start">
                        {row.assignee_name ? (
                          <div className="flex items-center gap-1.5">
                            <User className="size-3 text-muted-foreground" />
                            <span>{row.assignee_name}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground italic">{t('unassigned')}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-end">
                        {canUpload && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setUploadModal({
                                open: true,
                                clientId: row.client_id,
                                fileId: row.document_type_scope === 'client' ? null : row.file_id,
                                documentTypeId: row.document_type_id,
                                documentId: row.document_id,
                                title: row.document_type_name,
                              })
                            }
                            className="h-7 text-xs px-2.5 gap-1 border-dashed"
                          >
                            <Upload className="size-3" />
                            <span>{t('actions.upload')}</span>
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Reject Modal */}
      <RejectDialog
        open={rejectModal.open}
        onOpenChange={(open) => setRejectModal((prev) => ({ ...prev, open }))}
        versionId={rejectModal.versionId}
        documentTitle={rejectModal.documentTitle}
        contextPath={pathname}
        onSuccess={() => router.refresh()}
      />

      {/* Quick Upload Modal */}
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
