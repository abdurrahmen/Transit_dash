'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Clock, Upload, User } from 'lucide-react';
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
import type { QueueMissingItem, UploadModalState } from './documents-queue-types';

interface QueueMissingTableProps {
  items: QueueMissingItem[];
  canUpload: boolean;
  onUpload: (modal: UploadModalState) => void;
}

export function QueueMissingTable({ items, canUpload, onUpload }: QueueMissingTableProps) {
  const t = useTranslations('documents.queue');

  return (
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
          {items.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                {t('noMissing')}
              </TableCell>
            </TableRow>
          ) : (
            items.map((row) => (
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
                        onUpload({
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
  );
}
