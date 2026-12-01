'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { CheckCircle2, ExternalLink, XCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { fr, arDZ } from 'date-fns/locale';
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
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/locale';
import type { QueueToVerifyItem } from './documents-queue-types';

interface QueueToVerifyTableProps {
  items: QueueToVerifyItem[];
  locale: Locale;
  canVerify: boolean;
  verifyingId: string | null;
  onVerify: (versionId: string) => void;
  onReject: (versionId: string, documentTitle: string) => void;
}

export function QueueToVerifyTable({
  items,
  locale,
  canVerify,
  verifyingId,
  onVerify,
  onReject,
}: QueueToVerifyTableProps) {
  const t = useTranslations('documents.queue');

  const getRelativeTime = (isoString: string) => {
    try {
      return formatDistanceToNow(new Date(isoString), {
        addSuffix: true,
        locale: locale === 'ar' ? arDZ : fr,
      });
    } catch {
      return isoString;
    }
  };

  return (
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
          {items.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                {t('noToVerify')}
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
                          onClick={() => onVerify(row.version_id)}
                          disabled={verifyingId === row.version_id}
                          className="h-7 text-xs px-2 gap-1"
                        >
                          <CheckCircle2 className="size-3" />
                          <span>{t('actions.verify')}</span>
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => onReject(row.version_id, row.document_type_name)}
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
  );
}
