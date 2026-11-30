'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  MoreHorizontal,
  Edit,
  GitCommit,
  UserCheck,
  Printer,
  History,
  CheckCircle,
  XCircle,
  MessageSquare,
  Calculator,
  ScrollText,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { StageKey } from './stage-rail';

export interface AssigneeOption {
  userId: string;
  name: string;
  openFilesCount?: number;
}

interface FileHeaderActionsProps {
  fileId: string;
  isOpen: boolean;
  stage: StageKey;
  canUpdate: boolean;
  canChangeStage: boolean;
  canAssign: boolean;
  canClose: boolean;
  canCancel: boolean;
  canReadAudit?: boolean;
  assignees: AssigneeOption[];
  currentAssigneeId?: string | null;
  onChangeStageClick: () => void;
  onShareWhatsAppClick?: () => void;
  onCalculatorClick?: () => void;
  onExportCustomsClick?: () => void;
  onAssignSubmit: (assigneeId: string) => Promise<{ success: boolean; error?: string }>;
  onCloseSubmit: () => Promise<{ success: boolean; error?: string }>;
  onCancelSubmit: (reason: string) => Promise<{ success: boolean; error?: string }>;
}

export function FileHeaderActions({
  fileId,
  isOpen,
  stage,
  canUpdate,
  canChangeStage,
  canAssign,
  canClose,
  canCancel,
  canReadAudit,
  assignees,
  currentAssigneeId,
  onChangeStageClick,
  onShareWhatsAppClick,
  onCalculatorClick,
  onExportCustomsClick,
  onAssignSubmit,
  onCloseSubmit,
  onCancelSubmit,
}: FileHeaderActionsProps) {
  const router = useRouter();
  const t = useTranslations('files.actions');
  const tCommon = useTranslations('common');

  const [assignDialogOpen, setAssignDialogOpen] = React.useState(false);
  const [selectedAssignee, setSelectedAssignee] = React.useState(currentAssigneeId || '');
  const [closeDialogOpen, setCloseDialogOpen] = React.useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = React.useState(false);
  const [cancelReason, setCancelReason] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const isClosable = stage === 'delivery_invoicing';

  const handlePrint = () => {
    window.print();
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignee) return;

    setLoading(true);
    setError(null);
    try {
      const res = await onAssignSubmit(selectedAssignee);
      if (res.success) {
        setAssignDialogOpen(false);
      } else if (res.error) {
        setError(res.error);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la réattribution');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = async () => {
    setLoading(true);
    try {
      const res = await onCloseSubmit();
      if (res.success) {
        setCloseDialogOpen(false);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelReason.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const res = await onCancelSubmit(cancelReason.trim());
      if (res.success) {
        setCancelDialogOpen(false);
      } else if (res.error) {
        setError(res.error);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’annulation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-1.5 h-8">
            <MoreHorizontal className="size-4" />
            <span className="sr-only sm:not-sr-only sm:inline-block">
              {t('actionsButton')}
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          {isOpen && canUpdate && (
            <DropdownMenuItem onClick={() => router.push(`/files/${fileId}/edit`)}>
              <Edit className="size-4 me-2" />
              <span>{t('editDetails')}</span>
            </DropdownMenuItem>
          )}

          {isOpen && canChangeStage && (
            <DropdownMenuItem onClick={onChangeStageClick}>
              <GitCommit className="size-4 me-2" />
              <span>{t('changeStage')}</span>
            </DropdownMenuItem>
          )}

          {isOpen && canAssign && (
            <DropdownMenuItem onClick={() => setAssignDialogOpen(true)}>
              <UserCheck className="size-4 me-2" />
              <span>{t('reassign')}</span>
            </DropdownMenuItem>
          )}

          {onShareWhatsAppClick && (
            <DropdownMenuItem onClick={onShareWhatsAppClick}>
              <MessageSquare className="size-4 me-2 text-success" />
              <span>{t('shareWhatsApp')}</span>
            </DropdownMenuItem>
          )}

          {onCalculatorClick && (
            <DropdownMenuItem onClick={onCalculatorClick}>
              <Calculator className="size-4 me-2 text-primary" />
              <span>{t('customsCalculator')}</span>
            </DropdownMenuItem>
          )}

          {onExportCustomsClick && (
            <DropdownMenuItem onClick={onExportCustomsClick}>
              <ScrollText className="size-4 me-2 text-primary" />
              <span>{t('exportCustoms')}</span>
            </DropdownMenuItem>
          )}

          <DropdownMenuItem onClick={handlePrint}>
            <Printer className="size-4 me-2" />
            <span>{t('printSummary')}</span>
          </DropdownMenuItem>

          {canReadAudit && (
            <DropdownMenuItem onClick={() => router.push(`/audit?file=${fileId}`)}>
              <History className="size-4 me-2" />
              <span>{t('viewAuditLog')}</span>
            </DropdownMenuItem>
          )}

          {isOpen && (canClose || canCancel) && <DropdownMenuSeparator />}

          {isOpen && canClose && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div>
                    <DropdownMenuItem
                      disabled={!isClosable}
                      onClick={() => setCloseDialogOpen(true)}
                      className={!isClosable ? 'opacity-50 cursor-not-allowed' : ''}
                    >
                      <CheckCircle className="size-4 me-2 text-success" />
                      <span>{t('closeFile')}</span>
                    </DropdownMenuItem>
                  </div>
                </TooltipTrigger>
                {!isClosable && (
                  <TooltipContent side="left" className="text-xs">
                    {t('closeTooltipNotClosable')}
                  </TooltipContent>
                )}
              </Tooltip>
            </TooltipProvider>
          )}

          {isOpen && canCancel && (
            <DropdownMenuItem
              onClick={() => {
                setCancelReason('');
                setError(null);
                setCancelDialogOpen(true);
              }}
              className="text-destructive focus:text-destructive"
            >
              <XCircle className="size-4 me-2" />
              <span>{t('cancelFile')}</span>
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Reassign Dialog */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{t('reassignTitle')}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAssign} className="space-y-4">
            {error && (
              <div className="p-2 text-xs rounded bg-destructive-subtle text-destructive-subtle-foreground">
                {error}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="assignee-select">{t('selectAssignee')}</Label>
              <Select value={selectedAssignee} onValueChange={setSelectedAssignee}>
                <SelectTrigger id="assignee-select" className="w-full">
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
                onClick={() => setAssignDialogOpen(false)}
                disabled={loading}
              >
                {tCommon('cancel')}
              </Button>
              <Button type="submit" disabled={loading || !selectedAssignee}>
                {loading ? tCommon('loading') : tCommon('save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Close File Confirmation Dialog */}
      <ConfirmDialog
        open={closeDialogOpen}
        onOpenChange={setCloseDialogOpen}
        title={t('closeConfirmTitle')}
        description={t('closeConfirmDescription')}
        confirmLabel={t('closeConfirmButton')}
        cancelLabel={tCommon('cancel')}
        onConfirm={handleClose}
      />

      {/* Cancel File Dialog with Required Reason */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="text-destructive">{t('cancelDialogTitle')}</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {t('cancelDialogDescription')}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCancel} className="space-y-4">
            {error && (
              <div className="p-2 text-xs rounded bg-destructive-subtle text-destructive-subtle-foreground">
                {error}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="cancel-reason">{t('cancelReasonLabel')}</Label>
              <Textarea
                id="cancel-reason"
                value={cancelReason}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setCancelReason(e.target.value)}
                required
                placeholder={t('cancelReasonPlaceholder')}
                className="text-xs min-h-[80px]"
                autoFocus
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCancelDialogOpen(false)}
                disabled={loading}
              >
                {tCommon('cancel')}
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={loading || !cancelReason.trim()}
              >
                {loading ? tCommon('loading') : t('cancelConfirmButton')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
