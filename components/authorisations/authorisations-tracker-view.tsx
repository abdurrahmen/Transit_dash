'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Search,
  Plus,
  MoreHorizontal,
  FileCheck,
  Clock,
  ExternalLink,
  CheckCircle2,
  XCircle,
  FileText,
  Trash2,
  Edit,
  Send,
  Building2,
} from 'lucide-react';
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
} from './authorisation-sheet';
import {
  deleteAuthorisationAction,
  markAuthorisationRequestedAction,
  markAuthorisationSingleWindowAction,
} from '@/app/(app)/authorisations/actions';
import { toast } from 'sonner';

export interface AuthorisationItem {
  id: string;
  firm_id: string;
  client_id: string;
  client_name: string;
  file_id: string | null;
  file_number: string | null;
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
  updated_at: string;
  created_at: string;
  document?: {
    id: string;
    current_version_id: string | null;
    original_name: string | null;
  } | null;
}

interface AuthorisationsTrackerViewProps {
  firmId: string;
  authorisations: AuthorisationItem[];
  clients: AuthorisationClientOption[];
  files: AuthorisationFileOption[];
  documentTypeId?: string;
  activeTab: 'todo' | 'expiring' | 'all';
  warningDays: number;
  canWrite: boolean;
  canReadFiles: boolean;
}

export function AuthorisationsTrackerView({
  firmId,
  authorisations,
  clients,
  files,
  documentTypeId,
  activeTab,
  warningDays,
  canWrite,
  canReadFiles,
}: AuthorisationsTrackerViewProps) {
  const t = useTranslations('authorisations');
  const tCommon = useTranslations('common');
  const locale = useLocale() as 'fr' | 'ar';
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Search and Filters
  const [searchQuery, setSearchQuery] = React.useState(searchParams.get('q') || '');
  const [clientFilter, setClientFilter] = React.useState(searchParams.get('client') || 'all');
  const [statusFilter, setStatusFilter] = React.useState(searchParams.get('status') || 'all');

  // Sheet state derived from searchParams URL
  const sheetParam = searchParams.get('authorisation');
  const sheetOpen = Boolean(sheetParam);
  const [sheetDefaultStatus, setSheetDefaultStatus] = React.useState<
    'to_request' | 'requested' | 'obtained' | 'refused' | undefined
  >(undefined);

  const selectedAuth = React.useMemo(() => {
    if (!sheetParam || sheetParam === 'new') return null;
    return authorisations.find((a) => a.id === sheetParam) || null;
  }, [sheetParam, authorisations]);

  // Delete modal state
  const [deleteModal, setDeleteModal] = React.useState<{
    open: boolean;
    id: string | null;
    kind: string;
  }>({ open: false, id: null, kind: '' });
  const [deleteLoading, setDeleteLoading] = React.useState(false);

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

  const openNewSheet = () => {
    setSheetDefaultStatus(undefined);
    updateUrl({ authorisation: 'new' });
  };

  const openEditSheet = (
    item: AuthorisationItem,
    presetStatus?: 'to_request' | 'requested' | 'obtained' | 'refused'
  ) => {
    setSheetDefaultStatus(presetStatus);
    updateUrl({ authorisation: item.id });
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

  // Filter and Partition into 3 tabs
  const todoList = React.useMemo(() => {
    return authorisations
      .filter((a) => a.status === 'to_request' || a.status === 'requested')
      .sort((a, b) => {
        if (!a.requested_on && b.requested_on) return -1;
        if (a.requested_on && !b.requested_on) return 1;
        if (!a.requested_on && !b.requested_on) {
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        }
        return new Date(a.requested_on!).getTime() - new Date(b.requested_on!).getTime();
      });
  }, [authorisations]);

  const expiringList = React.useMemo(() => {
    return authorisations
      .filter((a) => {
        if (a.status !== 'obtained' || !a.expires_on) return false;
        const days = calculateDaysLeft(a.expires_on);
        const sev = calculateSeverity(days, warningDays);
        return sev === 'overdue' || sev === 'soon';
      })
      .sort((a, b) => new Date(a.expires_on!).getTime() - new Date(b.expires_on!).getTime());
  }, [authorisations, warningDays]);

  const allList = React.useMemo(() => {
    return [...authorisations].sort(
      (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );
  }, [authorisations]);

  const filterItem = (item: AuthorisationItem) => {
    if (clientFilter !== 'all' && item.client_id !== clientFilter) return false;
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchKind = (getAuthorisationKindLabel(item.kind, locale) || item.kind)
        .toLowerCase()
        .includes(q);
      const matchClient = item.client_name.toLowerCase().includes(q);
      const matchFile = item.file_number?.toLowerCase().includes(q);
      const matchRef = item.reference?.toLowerCase().includes(q);
      const matchBody = item.issuing_body?.toLowerCase().includes(q);
      if (!matchKind && !matchClient && !matchFile && !matchRef && !matchBody) return false;
    }
    return true;
  };

  const filteredTodo = todoList.filter(filterItem);
  const filteredExpiring = expiringList.filter(filterItem);
  const filteredAll = allList.filter(filterItem);

  const getStatusBadge = (item: AuthorisationItem) => {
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

  const renderTableRows = (list: AuthorisationItem[], emptyMessage: string) => {
    if (list.length === 0) {
      return (
        <TableRow>
          <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
            {emptyMessage}
          </TableCell>
        </TableRow>
      );
    }

    return list.map((row) => {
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

          {/* 2. Client */}
          <TableCell className="text-start">
            <Link
              href={`/clients/${row.client_id}`}
              className="text-foreground hover:text-primary transition-colors hover:underline"
            >
              {row.client_name}
            </Link>
          </TableCell>

          {/* 3. File */}
          <TableCell className="text-start font-mono">
            {row.file_id && row.file_number ? (
              canReadFiles ? (
                <Link
                  href={`/files/${row.file_id}?tab=authorisations`}
                  className="text-primary hover:underline"
                >
                  {row.file_number}
                </Link>
              ) : (
                <span>{row.file_number}</span>
              )
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </TableCell>

          {/* 4. Body & Reference */}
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

          {/* 5. Status Badge */}
          <TableCell className="text-start">{getStatusBadge(row)}</TableCell>

          {/* 6. Requested On */}
          <TableCell className="text-start">
            {row.requested_on ? (
              <span className="font-mono text-muted-foreground">
                {formatDate(row.requested_on, 'short', locale)}
              </span>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </TableCell>

          {/* 7. Expires On (DeadlineChip for obtained) */}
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

          {/* 8. Single Window */}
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

          {/* 9. Actions Menu */}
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
                  {canWrite && row.status === 'to_request' && (
                    <DropdownMenuItem
                      onClick={() => handleMarkRequested(row.id, kindLabel)}
                      className="gap-2 cursor-pointer"
                    >
                      <Send className="size-3.5 text-primary" />
                      <span>{t('actions.markRequested')}</span>
                    </DropdownMenuItem>
                  )}

                  {canWrite && !row.single_window_entered_on && (
                    <DropdownMenuItem
                      onClick={() => handleMarkSingleWindow(row.id, kindLabel)}
                      className="gap-2 cursor-pointer"
                    >
                      <Building2 className="size-3.5 text-primary" />
                      <span>{t('actions.markSingleWindow')}</span>
                    </DropdownMenuItem>
                  )}

                  {canWrite && row.status !== 'obtained' && (
                    <DropdownMenuItem
                      onClick={() => openEditSheet(row, 'obtained')}
                      className="gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="size-3.5 text-success" />
                      <span>{t('actions.markObtained')}</span>
                    </DropdownMenuItem>
                  )}

                  {canWrite && row.status !== 'refused' && (
                    <DropdownMenuItem
                      onClick={() => openEditSheet(row, 'refused')}
                      className="gap-2 cursor-pointer"
                    >
                      <XCircle className="size-3.5 text-destructive" />
                      <span>{t('actions.markRefused')}</span>
                    </DropdownMenuItem>
                  )}

                  <DropdownMenuSeparator />

                  {canWrite && (
                    <DropdownMenuItem
                      onClick={() => openEditSheet(row)}
                      className="gap-2 cursor-pointer"
                    >
                      <Edit className="size-3.5" />
                      <span>{tCommon('edit')}</span>
                    </DropdownMenuItem>
                  )}

                  {row.file_id && canReadFiles && (
                    <DropdownMenuItem asChild className="gap-2 cursor-pointer">
                      <Link href={`/files/${row.file_id}?tab=authorisations`}>
                        <ExternalLink className="size-3.5" />
                        <span>{t('actions.openFile')}</span>
                      </Link>
                    </DropdownMenuItem>
                  )}

                  {canWrite && (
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
    });
  };

  return (
    <div className="space-y-6">
      {/* Header and New Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground">{t('title')}</h1>
          <p className="text-xs text-muted-foreground">{t('subtitle')}</p>
        </div>

        {canWrite && (
          <Button onClick={openNewSheet} size="sm" className="h-8 gap-1.5 text-xs">
            <Plus className="size-3.5" />
            <span>{t('actions.newAuthorisation')}</span>
          </Button>
        )}
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b">
          <TabsList className="bg-muted/60 p-1">
            <TabsTrigger value="todo" className="gap-2 text-xs">
              <FileCheck className="size-3.5" />
              <span>{t('tabs.todo')}</span>
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 min-w-4">
                {todoList.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="expiring" className="gap-2 text-xs">
              <Clock className="size-3.5" />
              <span>{t('tabs.expiring')}</span>
              <Badge
                variant={expiringList.length > 0 ? 'destructive' : 'secondary'}
                className="text-[10px] px-1.5 py-0 h-4 min-w-4"
              >
                {expiringList.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="all" className="gap-2 text-xs">
              <span>{t('tabs.all')}</span>
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 min-w-4">
                {allList.length}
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

            {/* Status Filter (Relevant for All tab) */}
            {activeTab === 'all' && (
              <Select
                value={statusFilter}
                onValueChange={(val) => {
                  setStatusFilter(val);
                  updateUrl({ status: val });
                }}
              >
                <SelectTrigger className="h-8 text-xs w-36">
                  <SelectValue placeholder={t('filterStatus')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('allStatuses')}</SelectItem>
                  <SelectItem value="to_request">{t('status.to_request')}</SelectItem>
                  <SelectItem value="requested">{t('status.requested')}</SelectItem>
                  <SelectItem value="obtained">{t('status.obtained')}</SelectItem>
                  <SelectItem value="refused">{t('status.refused')}</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        {/* Tab 1: To Do */}
        <TabsContent value="todo" className="pt-2">
          <div className="border rounded-lg bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="text-xs">
                  <TableHead className="font-semibold text-start">{t('columns.kind')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.client')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.file')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.reference')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.status')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.requestedOn')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.expiresOn')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.singleWindow')}</TableHead>
                  <TableHead className="font-semibold text-end">{t('columns.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs">
                {renderTableRows(filteredTodo, t('noTodo'))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Tab 2: Expiring */}
        <TabsContent value="expiring" className="pt-2">
          <div className="border rounded-lg bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="text-xs">
                  <TableHead className="font-semibold text-start">{t('columns.kind')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.client')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.file')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.reference')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.status')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.requestedOn')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.expiresOn')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.singleWindow')}</TableHead>
                  <TableHead className="font-semibold text-end">{t('columns.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs">
                {renderTableRows(filteredExpiring, t('noExpiring'))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Tab 3: All */}
        <TabsContent value="all" className="pt-2">
          <div className="border rounded-lg bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="text-xs">
                  <TableHead className="font-semibold text-start">{t('columns.kind')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.client')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.file')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.reference')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.status')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.requestedOn')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.expiresOn')}</TableHead>
                  <TableHead className="font-semibold text-start">{t('columns.singleWindow')}</TableHead>
                  <TableHead className="font-semibold text-end">{t('columns.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs">
                {renderTableRows(filteredAll, t('noAuthorisations'))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Slide-over Sheet for Create / Edit */}
      <AuthorisationSheet
        open={sheetOpen}
        onOpenChange={(open) => {
          if (!open) {
            setSheetDefaultStatus(undefined);
            updateUrl({ authorisation: '' });
          }
        }}
        firmId={firmId}
        authorisation={selectedAuth}
        defaultStatus={sheetDefaultStatus}
        clients={clients}
        files={files}
        documentTypeId={documentTypeId}
        canWrite={canWrite}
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
