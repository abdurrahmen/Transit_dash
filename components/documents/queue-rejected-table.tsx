'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ExternalLink, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/locale';
import type { QueueRejectedItem, UploadModalState } from './documents-queue-types';

interface QueueRejectedTableProps {
  items: QueueRejectedItem[];
  locale: Locale;
  canUpload: boolean;
  onUpload: (modal: UploadModalState) => void;
}

export function QueueRejectedTable({
  items,
  locale,
  canUpload,
  onUpload,
}: QueueRejectedTableProps) {
  const t = useTranslations('documents.queue');

  return (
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
          {items.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                {t('noRejected')}
              </TableCell>
            </TableRow>
          ) : (
            items.map((row) => (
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
                          onUpload({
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
  );
}
