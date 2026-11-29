'use client';

import * as React from 'react';
import Link from 'next/link';
import { useTranslations, useLocale } from 'next-intl';
import { FolderPlus, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { StatusBadge } from '@/components/ui/status-badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { DeadlineChip } from './deadline-chip';
import { BulkAssignDialog } from './bulk-assign-dialog';
import { formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Database } from '@/types/database';
import type { AssigneeOption } from './file-header-actions';
import { assignFilesAction } from '@/app/(app)/files/actions';

export type FileListItem = Database['public']['Views']['file_list']['Row'];

interface FileListTableProps {
  files: FileListItem[];
  totalCount: number;
  currentPage: number;
  pageSize: number;
  canCreate: boolean;
  canAssign: boolean;
  assignees: AssigneeOption[];
  isAttentionView?: boolean;
}

export function FileListTable({
  files,
  totalCount,
  currentPage,
  pageSize,
  canCreate,
  canAssign,
  assignees,
}: FileListTableProps) {
  const t = useTranslations('files.list');
  const tStages = useTranslations('files.stages');
  const locale = useLocale() as 'fr' | 'ar';

  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [bulkAssignOpen, setBulkAssignOpen] = React.useState(false);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(files.map((f) => f.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds((prev) => [...prev, id]);
    } else {
      setSelectedIds((prev) => prev.filter((item) => item !== id));
    }
  };

  const handleBulkAssign = async (assigneeId: string) => {
    const res = await assignFilesAction(selectedIds, assigneeId);
    if (res.success) {
      setSelectedIds([]);
    }
    return res;
  };

  if (files.length === 0) {
    return (
      <div className="py-16 text-center border rounded-lg bg-card space-y-4">
        <div className="size-12 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
          <FileText className="size-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-foreground">
            {t('emptyTitle')}
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {t('emptyDescription')}
          </p>
        </div>
        {canCreate && (
          <Button asChild size="sm" className="gap-1.5 text-xs">
            <Link href="/files/new">
              <FolderPlus className="size-4" />
              <span>{t('newFileButton')}</span>
            </Link>
          </Button>
        )}
      </div>
    );
  }

  const allSelected = files.length > 0 && selectedIds.length === files.length;
  const someSelected = selectedIds.length > 0 && selectedIds.length < files.length;

  return (
    <>
      <div className="border rounded-lg bg-card overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-muted/50 border-b text-muted-foreground font-medium select-none">
              <tr>
                {canAssign && (
                  <th className="py-3 px-3 text-start w-10">
                    <Checkbox
                      checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                      onCheckedChange={handleSelectAll}
                      aria-label={t('selectAllAria')}
                    />
                  </th>
                )}
                <th className="py-3 px-3 text-start font-medium">{t('colNumber')}</th>
                <th className="py-3 px-3 text-start font-medium">{t('colClient')}</th>
                <th className="py-3 px-3 text-start font-medium">{t('colGoods')}</th>
                <th className="py-3 px-3 text-start font-medium">{t('colStage')}</th>
                <th className="py-3 px-3 text-start font-medium">{t('colDeadline')}</th>
                <th className="py-3 px-3 text-start font-medium">{t('colAssignee')}</th>
                <th className="py-3 px-3 text-end font-medium">{t('colUpdated')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {files.map((file) => {
                const isSelected = selectedIds.includes(file.id);
                const initials = (file.assignee_name || 'U')
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <tr
                    key={file.id}
                    className={cn(
                      'hover:bg-muted/20 transition-colors group',
                      isSelected && 'bg-primary-subtle/30'
                    )}
                  >
                    {canAssign && (
                      <td className="py-2.5 px-3">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={(checked) =>
                            handleSelectRow(file.id, Boolean(checked))
                          }
                          aria-label={`Sélectionner dossier ${file.number}`}
                        />
                      </td>
                    )}

                    {/* File Number (Mono link) */}
                    <td className="py-2.5 px-3 font-mono font-bold">
                      <Link
                        href={`/files/${file.id}`}
                        className="text-primary hover:underline"
                      >
                        {file.number}
                      </Link>
                    </td>

                    {/* Client Name */}
                    <td className="py-2.5 px-3 font-medium text-foreground truncate max-w-[150px]">
                      <Link
                        href={`/clients/${file.client_id}`}
                        className="hover:underline"
                      >
                        {file.client_name}
                      </Link>
                    </td>

                    {/* Goods description */}
                    <td className="py-2.5 px-3 text-muted-foreground truncate max-w-[200px]">
                      {file.goods_description}
                    </td>

                    {/* Stage & Channel */}
                    <td className="py-2.5 px-3">
                      <div className="space-y-1">
                        <StatusBadge variant="neutral" className="text-[11px] font-normal">
                          {tStages(file.stage as Parameters<typeof tStages>[0])}
                        </StatusBadge>

                        {/* Customs channel indicator dot */}
                        {file.customs_channel && (
                          <div className="flex items-center gap-1 ps-1">
                            <span
                              className={cn(
                                'size-1.5 rounded-full',
                                file.customs_channel === 'green' && 'bg-success',
                                file.customs_channel === 'orange' && 'bg-warning',
                                file.customs_channel === 'red' && 'bg-destructive'
                              )}
                            />
                            <span className="text-[10px] text-muted-foreground capitalize">
                              {file.customs_channel}
                            </span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Next Deadline */}
                    <td className="py-2.5 px-3">
                      {file.next_deadline_on &&
                      file.next_deadline_kind &&
                      file.next_deadline_severity ? (
                        <DeadlineChip
                          kind={file.next_deadline_kind}
                          dueOn={file.next_deadline_on}
                          daysLeft={
                            Math.round(
                              (new Date(file.next_deadline_on).getTime() -
                                new Date().setHours(0, 0, 0, 0)) /
                                86400000
                            )
                          }
                          severity={file.next_deadline_severity}
                        />
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </td>

                    {/* Assignee */}
                    <td className="py-2.5 px-3">
                      {file.assignee_name ? (
                        <div className="flex items-center gap-1.5">
                          <Avatar className="size-5 shrink-0">
                            <AvatarFallback className="text-[9px]">
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                          <span className="truncate max-w-[120px] text-foreground">
                            {file.assignee_name}
                          </span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground italic text-xs">
                          {t('unassigned')}
                        </span>
                      )}
                    </td>

                    {/* Updated */}
                    <td className="py-2.5 px-3 text-end font-mono text-muted-foreground whitespace-nowrap">
                      {formatRelativeTime(file.updated_at, locale)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex items-center justify-between px-4 py-3 border-t bg-muted/20 text-xs text-muted-foreground">
          <div>
            {t('paginationInfo', {
              start: Math.min(totalCount, (currentPage - 1) * pageSize + 1),
              end: Math.min(totalCount, currentPage * pageSize),
              total: totalCount,
            })}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              disabled={currentPage <= 1}
              asChild={currentPage > 1}
              className="size-7"
            >
              {currentPage > 1 ? (
                <Link href={`?page=${currentPage - 1}`}>
                  <ChevronLeft className="size-3.5 rtl:rotate-180" />
                </Link>
              ) : (
                <ChevronLeft className="size-3.5 rtl:rotate-180" />
              )}
            </Button>

            <span className="font-mono text-xs text-foreground px-1">
              {currentPage} / {totalPages}
            </span>

            <Button
              variant="outline"
              size="icon"
              disabled={currentPage >= totalPages}
              asChild={currentPage < totalPages}
              className="size-7"
            >
              {currentPage < totalPages ? (
                <Link href={`?page=${currentPage + 1}`}>
                  <ChevronRight className="size-3.5 rtl:rotate-180" />
                </Link>
              ) : (
                <ChevronRight className="size-3.5 rtl:rotate-180" />
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Bulk Assign Dialog */}
      <BulkAssignDialog
        open={bulkAssignOpen}
        onOpenChange={setBulkAssignOpen}
        selectedFileIds={selectedIds}
        assignees={assignees}
        onAssignSubmit={handleBulkAssign}
      />
    </>
  );
}
