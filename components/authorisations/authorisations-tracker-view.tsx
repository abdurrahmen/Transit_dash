'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Plus } from 'lucide-react';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { resolveLocale } from '@/lib/i18n/locale';
import {
  AuthorisationSheet,
  type AuthorisationClientOption,
  type AuthorisationFileOption,
} from './authorisation-sheet';
import type { AuthorisationStatus } from './authorisation-sheet-types';
import type { AuthorisationItem } from './authorisation-status-badge';
import { AuthorisationsTable } from './authorisations-table';
import { AuthorisationsTrackerToolbar } from './authorisations-tracker-toolbar';
import {
  matchesAuthorisationFilters,
  partitionAuthorisations,
} from './authorisations-helpers';
import {
  deleteAuthorisationAction,
  markAuthorisationRequestedAction,
  markAuthorisationSingleWindowAction,
} from '@/app/(app)/authorisations/actions';
import { toast } from 'sonner';

export type { AuthorisationItem } from './authorisation-status-badge';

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
  const locale = resolveLocale(useLocale());
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [searchQuery, setSearchQuery] = React.useState(searchParams.get('q') || '');
  const [clientFilter, setClientFilter] = React.useState(searchParams.get('client') || 'all');
  const [statusFilter, setStatusFilter] = React.useState(searchParams.get('status') || 'all');

  const sheetParam = searchParams.get('authorisation');
  const sheetOpen = Boolean(sheetParam);
  const [sheetDefaultStatus, setSheetDefaultStatus] = React.useState<
    AuthorisationStatus | undefined
  >(undefined);

  const selectedAuth = React.useMemo(() => {
    if (!sheetParam || sheetParam === 'new') return null;
    return authorisations.find((a) => a.id === sheetParam) || null;
  }, [sheetParam, authorisations]);

  const [deleteModal, setDeleteModal] = React.useState<{
    open: boolean;
    id: string | null;
    kind: string;
  }>({ open: false, id: null, kind: '' });
  const [deleteLoading, setDeleteLoading] = React.useState(false);

  const updateUrl = (updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, val]) => {
      if (!val || val === 'all') params.delete(key);
      else params.set(key, val);
    });
    router.push(`${pathname}?${params.toString()}`);
  };

  const openNewSheet = () => {
    setSheetDefaultStatus(undefined);
    updateUrl({ authorisation: 'new' });
  };

  const openEditSheet = (item: AuthorisationItem, presetStatus?: AuthorisationStatus) => {
    setSheetDefaultStatus(presetStatus);
    updateUrl({ authorisation: item.id });
  };

  const runAction = async (
    action: Promise<{ ok: boolean; error?: string }>,
    successMsg: string,
  ) => {
    const res = await action;
    if (res.ok) {
      toast.success(successMsg);
      router.refresh();
    } else {
      toast.error(res.error || tCommon('error'));
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.id) return;
    setDeleteLoading(true);
    await runAction(deleteAuthorisationAction(deleteModal.id, pathname), t('toasts.deleted'));
    setDeleteLoading(false);
    setDeleteModal({ open: false, id: null, kind: '' });
  };

  const { todoList, expiringList, allList } = React.useMemo(
    () => partitionAuthorisations(authorisations, warningDays),
    [authorisations, warningDays],
  );

  const filterItem = (item: AuthorisationItem) =>
    matchesAuthorisationFilters(item, { clientFilter, statusFilter, searchQuery, locale });

  const sharedTableProps = {
    locale,
    warningDays,
    canWrite,
    canReadFiles,
    onMarkRequested: (id: string, kind: string) =>
      runAction(markAuthorisationRequestedAction(id, pathname), t('toasts.markedRequested', { kind })),
    onMarkSingleWindow: (id: string, kind: string) =>
      runAction(markAuthorisationSingleWindowAction(id, pathname), t('toasts.markedSingleWindow', { kind })),
    onEdit: openEditSheet,
    onRequestDelete: (id: string, kind: string) => setDeleteModal({ open: true, id, kind }),
  };

  return (
    <div className="space-y-6">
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

      <Tabs value={activeTab} onValueChange={(val) => updateUrl({ tab: val })} className="w-full">
        <AuthorisationsTrackerToolbar
          activeTab={activeTab}
          todoCount={todoList.length}
          expiringCount={expiringList.length}
          allCount={allList.length}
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
          statusFilter={statusFilter}
          onStatusFilterChange={(val) => {
            setStatusFilter(val);
            updateUrl({ status: val });
          }}
          clients={clients}
        />

        <TabsContent value="todo" className="pt-2">
          <AuthorisationsTable
            list={todoList.filter(filterItem)}
            emptyMessage={t('noTodo')}
            {...sharedTableProps}
          />
        </TabsContent>
        <TabsContent value="expiring" className="pt-2">
          <AuthorisationsTable
            list={expiringList.filter(filterItem)}
            emptyMessage={t('noExpiring')}
            {...sharedTableProps}
          />
        </TabsContent>
        <TabsContent value="all" className="pt-2">
          <AuthorisationsTable
            list={allList.filter(filterItem)}
            emptyMessage={t('noAuthorisations')}
            {...sharedTableProps}
          />
        </TabsContent>
      </Tabs>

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
