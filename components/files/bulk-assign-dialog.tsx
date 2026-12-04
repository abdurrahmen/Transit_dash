'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { UserCheck } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { AssigneeOption } from './file-header-actions';
import type { ActionResult } from '@/lib/errors';

interface BulkAssignDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedFileIds: string[];
  assignees: AssigneeOption[];
  onAssignSubmit: (assigneeId: string) => Promise<ActionResult>;
}

export function BulkAssignDialog({
  open,
  onOpenChange,
  selectedFileIds,
  assignees,
  onAssignSubmit,
}: BulkAssignDialogProps) {
  const t = useTranslations('files.bulk');
  const tCommon = useTranslations('common');

  const [selectedAssignee, setSelectedAssignee] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setSelectedAssignee('');
      setError(null);
    }
    onOpenChange(newOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignee) return;

    setLoading(true);
    setError(null);
    try {
      const res = await onAssignSubmit(selectedAssignee);
      if (res.ok) {
        setSelectedAssignee('');
        onOpenChange(false);
      } else {
        setError(res.error);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la réattribution groupée');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <div className="flex items-center gap-2 text-primary font-semibold text-sm">
            <UserCheck className="size-4 shrink-0" />
            <span>{t('assignTitle')}</span>
          </div>
          <DialogTitle className="sr-only">{t('assignTitle')}</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t('assignDescription', { count: selectedFileIds.length })}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-2.5 text-xs rounded bg-destructive-subtle text-destructive-subtle-foreground">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="bulk-assignee">{t('selectAssignee')}</Label>
            <Select value={selectedAssignee} onValueChange={setSelectedAssignee}>
              <SelectTrigger id="bulk-assignee" className="w-full">
                <SelectValue placeholder={t('selectAssigneePlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                {assignees.map((a) => (
                  <SelectItem key={a.userId} value={a.userId}>
                    <span className="font-medium">{a.name}</span>
                    {typeof a.openFilesCount === 'number' && (
                      <span className="text-xs text-muted-foreground ms-2">
                        ({a.openFilesCount} {t('openFilesSuffix')})
                      </span>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              {tCommon('cancel')}
            </Button>
            <Button type="submit" disabled={loading || !selectedAssignee}>
              {loading ? tCommon('loading') : t('confirmButton')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
