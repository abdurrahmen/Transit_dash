'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  Building2,
  CheckCircle2,
  Edit,
  ExternalLink,
  FileText,
  MoreHorizontal,
  Send,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { AuthorisationStatus } from './authorisation-sheet-types';
import type { AuthorisationItem } from './authorisation-status-badge';

interface AuthorisationRowActionsProps {
  row: AuthorisationItem;
  kindLabel: string;
  canWrite: boolean;
  canReadFiles: boolean;
  onMarkRequested: (id: string, kindLabel: string) => void;
  onMarkSingleWindow: (id: string, kindLabel: string) => void;
  onEdit: (item: AuthorisationItem, presetStatus?: AuthorisationStatus) => void;
  onRequestDelete: (id: string, kindLabel: string) => void;
}

export function AuthorisationRowActions({
  row,
  kindLabel,
  canWrite,
  canReadFiles,
  onMarkRequested,
  onMarkSingleWindow,
  onEdit,
  onRequestDelete,
}: AuthorisationRowActionsProps) {
  const t = useTranslations('authorisations');
  const tCommon = useTranslations('common');

  return (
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
              onClick={() => onMarkRequested(row.id, kindLabel)}
              className="gap-2 cursor-pointer"
            >
              <Send className="size-3.5 text-primary" />
              <span>{t('actions.markRequested')}</span>
            </DropdownMenuItem>
          )}

          {canWrite && !row.single_window_entered_on && (
            <DropdownMenuItem
              onClick={() => onMarkSingleWindow(row.id, kindLabel)}
              className="gap-2 cursor-pointer"
            >
              <Building2 className="size-3.5 text-primary" />
              <span>{t('actions.markSingleWindow')}</span>
            </DropdownMenuItem>
          )}

          {canWrite && row.status !== 'obtained' && (
            <DropdownMenuItem
              onClick={() => onEdit(row, 'obtained')}
              className="gap-2 cursor-pointer"
            >
              <CheckCircle2 className="size-3.5 text-success" />
              <span>{t('actions.markObtained')}</span>
            </DropdownMenuItem>
          )}

          {canWrite && row.status !== 'refused' && (
            <DropdownMenuItem
              onClick={() => onEdit(row, 'refused')}
              className="gap-2 cursor-pointer"
            >
              <XCircle className="size-3.5 text-destructive" />
              <span>{t('actions.markRefused')}</span>
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          {canWrite && (
            <DropdownMenuItem onClick={() => onEdit(row)} className="gap-2 cursor-pointer">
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
                onClick={() => onRequestDelete(row.id, kindLabel)}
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
  );
}
