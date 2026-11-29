'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { archiveClientAction, restoreClientAction } from '../actions';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useErrorMessage } from '@/lib/use-error-message';

interface ClientHeaderActionsProps {
  clientId: string;
  isArchived: boolean;
  canWrite: boolean;
  canArchive: boolean;
  canCreateFile: boolean;
}

export function ClientHeaderActions({
  clientId,
  isArchived,
  canWrite,
  canArchive,
  canCreateFile,
}: ClientHeaderActionsProps) {
  const t = useTranslations('clients.detail');
  const tErr = useErrorMessage();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [confirmArchiveOpen, setConfirmArchiveOpen] = useState(false);
  const [confirmRestoreOpen, setConfirmRestoreOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleArchive = () => {
    setActionError(null);
    startTransition(async () => {
      const res = await archiveClientAction(clientId);
      if (!res.ok) {
        setActionError(res.error);
      } else {
        router.refresh();
      }
    });
  };

  const handleRestore = () => {
    setActionError(null);
    startTransition(async () => {
      const res = await restoreClientAction(clientId);
      if (!res.ok) {
        setActionError(res.error);
      } else {
        router.refresh();
      }
    });
  };

  return (
    <div className="flex flex-col items-end gap-2">
      {actionError && (
        <Alert variant="destructive" className="py-2 px-3 text-xs">
          <AlertDescription>{tErr(actionError)}</AlertDescription>
        </Alert>
      )}

      <div className="flex items-center gap-2">
        {canCreateFile && !isArchived && (
          <Button asChild variant="outline">
            <Link href={`/files/new?client=${clientId}`}>{t('newFileAction')}</Link>
          </Button>
        )}

        {canWrite && (
          <Button asChild variant="outline">
            <Link href={`/clients/${clientId}/edit`}>{t('editAction')}</Link>
          </Button>
        )}

        {canArchive &&
          (isArchived ? (
            <Button
              variant="secondary"
              onClick={() => setConfirmRestoreOpen(true)}
              disabled={isPending}
            >
              {t('restoreAction')}
            </Button>
          ) : (
            <Button
              variant="outline"
              className="text-destructive hover:text-destructive"
              onClick={() => setConfirmArchiveOpen(true)}
              disabled={isPending}
            >
              {t('archiveAction')}
            </Button>
          ))}
      </div>

      <ConfirmDialog
        open={confirmArchiveOpen}
        onOpenChange={setConfirmArchiveOpen}
        title={t('archiveConfirmTitle')}
        description={t('archiveConfirmDesc')}
        confirmLabel={t('archiveAction')}
        cancelLabel="Annuler"
        destructive
        onConfirm={handleArchive}
      />

      <ConfirmDialog
        open={confirmRestoreOpen}
        onOpenChange={setConfirmRestoreOpen}
        title={t('restoreConfirmTitle')}
        description={t('restoreConfirmDesc')}
        confirmLabel={t('restoreAction')}
        cancelLabel="Annuler"
        onConfirm={handleRestore}
      />
    </div>
  );
}
