'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate } from '@/lib/format';
import { calculateDaysLeft, calculateSeverity } from '@/lib/deadlines';
import { DeadlineChip } from '@/components/files/deadline-chip';
import { getAuthorisationKindLabel } from '@/lib/domain/authorisation-kinds';
import type { Locale } from '@/lib/i18n/locale';
import type { AuthorisationStatus } from './authorisation-sheet-types';
import { AuthorisationStatusBadge, type AuthorisationItem } from './authorisation-status-badge';
import { AuthorisationRowActions } from './authorisation-row-actions';

interface AuthorisationsTableProps {
  list: AuthorisationItem[];
  emptyMessage: string;
  locale: Locale;
  warningDays: number;
  canWrite: boolean;
  canReadFiles: boolean;
  onMarkRequested: (id: string, kindLabel: string) => void;
  onMarkSingleWindow: (id: string, kindLabel: string) => void;
  onEdit: (item: AuthorisationItem, presetStatus?: AuthorisationStatus) => void;
  onRequestDelete: (id: string, kindLabel: string) => void;
}

export function AuthorisationsTable({
  list,
  emptyMessage,
  locale,
  warningDays,
  canWrite,
  canReadFiles,
  onMarkRequested,
  onMarkSingleWindow,
  onEdit,
  onRequestDelete,
}: AuthorisationsTableProps) {
  const t = useTranslations('authorisations');

  return (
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
          {list.length === 0 ? (
            <TableRow>
              <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            list.map((row) => {
              const kindLabel = getAuthorisationKindLabel(row.kind, locale);
              const daysLeft = row.expires_on ? calculateDaysLeft(row.expires_on) : 0;
              const severity = row.expires_on
                ? calculateSeverity(daysLeft, warningDays)
                : ('ok' as const);

              return (
                <TableRow key={row.id}>
                  <TableCell className="font-semibold text-start">
                    <span className="text-foreground">{kindLabel}</span>
                  </TableCell>
                  <TableCell className="text-start">
                    <Link
                      href={`/clients/${row.client_id}`}
                      className="text-foreground hover:text-primary transition-colors hover:underline"
                    >
                      {row.client_name}
                    </Link>
                  </TableCell>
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
                  <TableCell className="text-start">
                    <AuthorisationStatusBadge item={row} warningDays={warningDays} />
                  </TableCell>
                  <TableCell className="text-start">
                    {row.requested_on ? (
                      <span className="font-mono text-muted-foreground">
                        {formatDate(row.requested_on, 'short', locale)}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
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
                  <TableCell className="text-end">
                    <AuthorisationRowActions
                      row={row}
                      kindLabel={kindLabel}
                      canWrite={canWrite}
                      canReadFiles={canReadFiles}
                      onMarkRequested={onMarkRequested}
                      onMarkSingleWindow={onMarkSingleWindow}
                      onEdit={onEdit}
                      onRequestDelete={onRequestDelete}
                    />
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
