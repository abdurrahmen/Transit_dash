'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { AlertCircle, Info } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import type { ActionResult } from '@/lib/errors';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ALL_STAGES, StageKey } from './stage-rail';
import type { Database } from '@/types/database';

interface ChangeStageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentStage: StageKey;
  declarationStatus: Database['public']['Enums']['declaration_status'];
  onSubmit: (toStage: StageKey, note?: string) => Promise<ActionResult>;
}

export function ChangeStageDialog({
  open,
  onOpenChange,
  currentStage,
  declarationStatus,
  onSubmit,
}: ChangeStageDialogProps) {
  const t = useTranslations('files.changeStage');
  const tStages = useTranslations('files.stages');
  const tCommon = useTranslations('common');

  const [toStage, setToStage] = React.useState<StageKey>(currentStage);
  const [note, setNote] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setToStage(currentStage);
      setNote('');
      setError(null);
    } else {
      setNote('');
      setError(null);
    }
    onOpenChange(newOpen);
  };

  const currentIndex = ALL_STAGES.indexOf(currentStage);
  const targetIndex = ALL_STAGES.indexOf(toStage);
  const isBackwards = targetIndex < currentIndex;
  const isSkipping = targetIndex > currentIndex + 1;

  // Reaching inspection or later requires lodged declaration
  const needsLodgedDeclaration = targetIndex >= ALL_STAGES.indexOf('inspection');
  const isDeclarationLodged = declarationStatus === 'lodged';
  const isTargetBlocked = needsLodgedDeclaration && !isDeclarationLodged;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (toStage === currentStage) {
      onOpenChange(false);
      return;
    }

    if (isBackwards && !note.trim()) {
      setError(t('noteRequiredForBackwards'));
      return;
    }

    if (isTargetBlocked) {
      setError(t('declarationNotLodged'));
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await onSubmit(toStage, note.trim() || undefined);
      if (res.ok) {
        onOpenChange(false);
      } else {
        setError(res.error);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur lors du changement d’étape');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{t('dialogTitle')}</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t('dialogDescription')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-2.5 text-xs rounded bg-destructive-subtle text-destructive-subtle-foreground flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="target-stage">{t('targetStageLabel')}</Label>
            <Select value={toStage} onValueChange={(val) => setToStage(val as StageKey)}>
              <SelectTrigger id="target-stage" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ALL_STAGES.map((s) => {
                  const sIdx = ALL_STAGES.indexOf(s);
                  const isBlocked = sIdx >= ALL_STAGES.indexOf('inspection') && !isDeclarationLodged;
                  return (
                    <SelectItem key={s} value={s} disabled={isBlocked}>
                      <span>{tStages(s as Parameters<typeof tStages>[0])}</span>
                      {isBlocked && (
                        <span className="ms-2 text-xs text-muted-foreground">
                          ({t('lodgeDeclarationFirstHint')})
                        </span>
                      )}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Skipped stages alert */}
          {isSkipping && (
            <Alert className="border-primary/20 bg-primary-subtle/30 text-xs py-2.5">
              <Info className="size-4 text-primary" />
              <AlertDescription className="text-xs">
                {t('skippingStagesNotice')}
              </AlertDescription>
            </Alert>
          )}

          {/* Backward transition alert & note */}
          {isBackwards && (
            <div className="space-y-2 pt-2 border-t">
              <div className="flex items-start gap-2 p-2.5 rounded bg-warning-subtle text-warning-subtle-foreground text-xs font-medium">
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <span>{t('backwardsWarning')}</span>
              </div>
              <Label htmlFor="backwards-note">{t('backwardsNoteLabel')}</Label>
              <Textarea
                id="backwards-note"
                value={note}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNote(e.target.value)}
                required
                placeholder={t('backwardsNotePlaceholder')}
                className="text-sm min-h-[70px]"
                autoFocus
              />
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              {tCommon('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={loading || toStage === currentStage || (isBackwards && !note.trim()) || isTargetBlocked}
            >
              {loading ? tCommon('loading') : tCommon('save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
