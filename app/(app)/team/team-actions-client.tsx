'use client';

import React, { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { revokeInviteAction, cancelDelegateAction, upsertDelegateAction } from './actions';
import { Trash2, XCircle, CheckCircle2 } from 'lucide-react';
import { useErrorMessage } from '@/lib/use-error-message';
import { todayDz } from '@/lib/format';

export function RevokeInviteButton({ id }: { id: string }) {
  const t = useTranslations('team');
  const tCommon = useTranslations('common');
  const getErrorMessage = useErrorMessage();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleRevoke = () => {
    startTransition(async () => {
      const res = await revokeInviteAction(id);
      if (!res.ok) {
        toast.error(getErrorMessage(res.error));
      } else {
        toast.success(tCommon('saved'));
        setOpen(false);
      }
    });
  };

  return (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => setOpen(true)}
        className="text-destructive hover:text-destructive hover:bg-destructive-subtle"
        title={t('revokeConfirmTitle')}
      >
        <Trash2 className="size-4" />
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t('revokeConfirmTitle')}
        description={t('revokeConfirmDesc')}
        confirmLabel={tCommon('delete')}
        cancelLabel={tCommon('cancel')}
        onConfirm={handleRevoke}
        destructive
        loading={isPending}
      />
    </>
  );
}

export function CancelDelegateButton({ id }: { id: string }) {
  const t = useTranslations('team');
  const tCommon = useTranslations('common');
  const getErrorMessage = useErrorMessage();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleCancel = () => {
    startTransition(async () => {
      const res = await cancelDelegateAction(id);
      if (!res.ok) {
        toast.error(getErrorMessage(res.error));
      } else {
        toast.success(tCommon('saved'));
        setOpen(false);
      }
    });
  };

  return (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => setOpen(true)}
        className="text-destructive hover:text-destructive hover:bg-destructive-subtle"
        title={t('cancelDelegateTitle')}
      >
        <XCircle className="size-4" />
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t('cancelDelegateTitle')}
        description={t('cancelDelegateDesc')}
        confirmLabel={tCommon('confirm')}
        cancelLabel={tCommon('cancel')}
        onConfirm={handleCancel}
        destructive
        loading={isPending}
      />
    </>
  );
}

export function MarkNotifiedButton({
  delegate,
}: {
  delegate: {
    id: string;
    membership_id: string;
    kind: 'licence_holder' | 'delegate';
    tasks: string[];
    customs_reference: string;
    declared_on: string;
    notes?: string | null;
  };
}) {
  const t = useTranslations('team');
  const tCommon = useTranslations('common');
  const getErrorMessage = useErrorMessage();
  const [isPending, startTransition] = useTransition();

  const handleMark = () => {
    const formData = new FormData();
    formData.set('delegate_id', delegate.id);
    formData.set('membership_id', delegate.membership_id);
    formData.set('kind', delegate.kind);
    delegate.tasks.forEach((task) => formData.append('tasks', task));
    formData.set('customs_reference', delegate.customs_reference);
    formData.set('declared_on', delegate.declared_on);
    if (delegate.notes) formData.set('notes', delegate.notes);
    formData.set('customs_notified_on', todayDz());

    startTransition(async () => {
      const res = await upsertDelegateAction(formData);
      if (!res.ok) {
        toast.error(getErrorMessage(res.error));
      } else {
        toast.success(tCommon('saved'));
      }
    });
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleMark}
      disabled={isPending}
      className="text-xs flex items-center gap-1.5"
    >
      <CheckCircle2 className="size-3.5 text-success" />
      <span>{t('markNotified')}</span>
    </Button>
  );
}
