'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { AlertCircle } from 'lucide-react';
import { rejectDocumentAction } from '@/app/(app)/documents/actions';

interface RejectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  versionId: string | null;
  documentTitle: string;
  contextPath?: string;
  onSuccess?: () => void;
}

export function RejectDialog({
  open,
  onOpenChange,
  versionId,
  documentTitle,
  contextPath,
  onSuccess,
}: RejectDialogProps) {
  const t = useTranslations('documents.reject');
  const tCommon = useTranslations('common');

  const [reason, setReason] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setReason('');
      setError(null);
    }
    onOpenChange(newOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!versionId) return;

    const trimmed = reason.trim();
    if (trimmed.length < 5) {
      setError(t('reasonMinLength'));
      return;
    }

    setLoading(true);
    setError(null);

    const res = await rejectDocumentAction(versionId, trimmed, contextPath);
    setLoading(false);

    if (!res.success) {
      setError(res.error || tCommon('error'));
      return;
    }

    handleOpenChange(false);
    if (onSuccess) {
      onSuccess();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t('title')}</DialogTitle>
            <DialogDescription>
              {t('description', { name: documentTitle })}
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive text-xs rounded-md flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="reject-reason" className="text-xs font-medium">
              {t('reasonLabel')} <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="reject-reason"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError(null);
              }}
              placeholder={t('reasonPlaceholder')}
              rows={3}
              className="text-xs"
              required
            />
            <p className="text-[11px] text-muted-foreground">
              {t('reasonHelp')}
            </p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleOpenChange(false)}
              disabled={loading}
            >
              {tCommon('cancel')}
            </Button>
            <Button
              type="submit"
              variant="destructive"
              size="sm"
              disabled={loading || reason.trim().length < 5}
            >
              {loading ? t('rejecting') : t('confirmReject')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
