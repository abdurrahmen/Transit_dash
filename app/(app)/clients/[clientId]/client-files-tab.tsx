'use client';

import * as React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { FolderPlus, FileText, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { Badge } from '@/components/ui/badge';
import { DeadlineChip } from '@/components/files/deadline-chip';
import { todayDz, daysBetween } from '@/lib/format';
import type { Database } from '@/types/database';

export type ClientFileListItem = Database['public']['Views']['file_list']['Row'];

interface ClientFilesTabProps {
  clientId: string;
  files: ClientFileListItem[];
  canCreateFile: boolean;
  isArchived: boolean;
}

const stageColorMap: Record<string, string> = {
  pre_domiciliation: 'bg-muted text-muted-foreground',
  shipment: 'bg-info-subtle text-info-subtle-foreground',
  delivery_order: 'bg-primary-subtle text-primary-subtle-foreground',
  declaration: 'bg-primary-subtle text-primary-subtle-foreground',
  inspection: 'bg-warning-subtle text-warning-subtle-foreground',
  duties_liquidation: 'bg-warning-subtle text-warning-subtle-foreground',
  customs_clearance: 'bg-success-subtle text-success-subtle-foreground',
  port_exit: 'bg-success-subtle text-success-subtle-foreground',
  delivery_invoicing: 'bg-success-subtle text-success-subtle-foreground',
};

const statusVariantMap: Record<string, 'neutral' | 'success' | 'destructive'> = {
  open: 'neutral',
  closed: 'success',
  cancelled: 'destructive',
};

export function ClientFilesTab({
  clientId,
  files,
  canCreateFile,
  isArchived,
}: ClientFilesTabProps) {
  const tFiles = useTranslations('files.list');
  const tStages = useTranslations('files.stages');
  const tStatus = useTranslations('files.status');
  const tCommon = useTranslations('common');

  if (files.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-8 text-center bg-card">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground mb-3">
          <FileText className="size-6" />
        </div>
        <h3 className="text-base font-semibold text-foreground mb-1">
          {tFiles('emptyTitle')}
        </h3>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto mb-4">
          {tFiles('emptyDesc')}
        </p>
        {canCreateFile && !isArchived && (
          <Button asChild>
            <Link href={`/files/new?client=${clientId}`} className="gap-1.5">
              <FolderPlus className="size-4" />
              <span>{tFiles('createFile')}</span>
            </Link>
          </Button>
        )}
      </div>
    );
  }

  const today = todayDz();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {files.length} {files.length === 1 ? 'dossier' : 'dossiers'}
        </p>
        {canCreateFile && !isArchived && (
          <Button asChild size="sm">
            <Link href={`/files/new?client=${clientId}`} className="gap-1.5">
              <FolderPlus className="size-4" />
              <span>{tFiles('createFile')}</span>
            </Link>
          </Button>
        )}
      </div>

      <div className="rounded-lg border border-border bg-card shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-muted/50 text-xs text-muted-foreground border-b border-border uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4 text-start font-medium">{tFiles('number')}</th>
                <th className="py-3 px-4 text-start font-medium">{tFiles('stage')}</th>
                <th className="py-3 px-4 text-start font-medium">{tFiles('status')}</th>
                <th className="py-3 px-4 text-start font-medium">{tFiles('description')}</th>
                <th className="py-3 px-4 text-start font-medium">{tFiles('nextDeadline')}</th>
                <th className="py-3 px-4 text-start font-medium">{tFiles('assignee')}</th>
                <th className="py-3 px-4 text-end font-medium">{tCommon('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {files.map((file) => {
                const daysLeft = file.next_deadline_on
                  ? daysBetween(today, file.next_deadline_on)
                  : 0;

                return (
                  <tr key={file.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4 font-mono font-medium">
                      <Link
                        href={`/files/${file.id}`}
                        className="text-primary hover:underline"
                      >
                        {file.number}
                      </Link>
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        variant="secondary"
                        className={stageColorMap[file.stage] || 'bg-muted text-muted-foreground'}
                      >
                        {tStages(file.stage as Parameters<typeof tStages>[0])}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge variant={statusVariantMap[file.status] || 'neutral'}>
                        {tStatus(file.status as Parameters<typeof tStatus>[0])}
                      </StatusBadge>
                    </td>
                    <td className="py-3 px-4 max-w-xs truncate text-muted-foreground">
                      {file.goods_description || '—'}
                    </td>
                    <td className="py-3 px-4">
                      {file.next_deadline_on &&
                      file.next_deadline_kind &&
                      file.next_deadline_severity ? (
                        <DeadlineChip
                          kind={file.next_deadline_kind}
                          dueOn={file.next_deadline_on}
                          daysLeft={daysLeft}
                          severity={file.next_deadline_severity}
                        />
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-muted-foreground text-xs">
                      {file.assignee_name || (
                        <span className="italic">{tFiles('unassigned')}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-end">
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/files/${file.id}`} className="gap-1">
                          <span>{tCommon('details')}</span>
                          <ExternalLink className="size-3.5" />
                        </Link>
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
