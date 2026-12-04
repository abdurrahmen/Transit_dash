'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Plus, Edit2, Trash2, AlertTriangle, Box, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  isStandardContainerNumber,
  COMMON_CONTAINER_TYPES,
  parseContainerNotes,
  serializeContainerNotes,
} from '@/lib/domain/container';
import { calculateDemurrageStatus } from '@/lib/deadlines';
import { formatNumber, formatDate } from '@/lib/format';
import type { Database } from '@/types/database';
import type { ActionResult } from '@/lib/errors';

export type ContainerRow = Database['public']['Tables']['file_containers']['Row'];

interface ContainersManagerProps {
  fileId: string;
  containers: ContainerRow[];
  canWrite: boolean;
  isOpen: boolean;
  arrivedOn?: string | null;
  shippingLine?: string | null;
  onAdd: (data: {
    containerNo: string;
    containerType?: string;
    sealNo?: string;
    weightKg?: number;
    notes?: string;
  }) => Promise<ActionResult>;
  onUpdate: (
    id: string,
    data: {
      containerNo: string;
      containerType?: string;
      sealNo?: string;
      weightKg?: number;
      notes?: string;
    }
  ) => Promise<ActionResult>;
  onDelete: (id: string) => Promise<ActionResult>;
}

export function ContainersManager({
  containers,
  canWrite,
  isOpen,
  arrivedOn,
  onAdd,
  onUpdate,
  onDelete,
}: ContainersManagerProps) {
  const t = useTranslations('files.containers');
  const tCommon = useTranslations('common');
  const locale = useLocale() as 'fr' | 'ar';

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingContainer, setEditingContainer] = React.useState<ContainerRow | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const [containerNo, setContainerNo] = React.useState('');
  const [containerType, setContainerType] = React.useState('40_HC');
  const [sealNo, setSealNo] = React.useState('');
  const [weightKg, setWeightKg] = React.useState('');
  const [notes, setNotes] = React.useState('');
  const [freeTimeDays, setFreeTimeDays] = React.useState('15');
  const [returnedAt, setReturnedAt] = React.useState('');
  const [dailyRate, setDailyRate] = React.useState('');
  const [currency, setCurrency] = React.useState('USD');

  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const isStandard = React.useMemo(() => {
    if (!containerNo.trim()) return true;
    return isStandardContainerNumber(containerNo.trim());
  }, [containerNo]);

  const openAdd = () => {
    setEditingContainer(null);
    setContainerNo('');
    setContainerType('40_HC');
    setSealNo('');
    setWeightKg('');
    setNotes('');
    setFreeTimeDays('15');
    setReturnedAt('');
    setDailyRate('');
    setCurrency('USD');
    setError(null);
    setDialogOpen(true);
  };

  const openEdit = (c: ContainerRow) => {
    setEditingContainer(c);
    setContainerNo(c.container_no);
    setContainerType(c.container_type || '');
    setSealNo(c.seal_no || '');
    setWeightKg(c.weight_kg ? String(c.weight_kg) : '');

    const meta = parseContainerNotes(c.notes);
    setFreeTimeDays(String(meta.freeTimeDays ?? 15));
    setReturnedAt(meta.returnedAt || '');
    setDailyRate(meta.dailyRate ? String(meta.dailyRate) : '');
    setCurrency(meta.currency || 'USD');
    setNotes(meta.textNotes || '');

    setError(null);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!containerNo.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const serializedNotes = serializeContainerNotes({
        freeTimeDays: parseInt(freeTimeDays, 10) || 15,
        returnedAt: returnedAt.trim() || null,
        dailyRate: dailyRate ? parseFloat(dailyRate) : null,
        currency,
        textNotes: notes.trim() || undefined,
      });

      const payload = {
        containerNo: containerNo.trim().toUpperCase(),
        containerType: containerType || undefined,
        sealNo: sealNo.trim() || undefined,
        weightKg: weightKg ? parseFloat(weightKg) : undefined,
        notes: serializedNotes || undefined,
      };

      const res = editingContainer
        ? await onUpdate(editingContainer.id, payload)
        : await onAdd(payload);

      if (res.ok) {
        setDialogOpen(false);
      } else {
        setError(res.error);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’enregistrement');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    setLoading(true);
    try {
      await onDelete(deletingId);
      setDeletingId(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Box className="size-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-foreground">
            {t('sectionTitle')} ({containers.length})
          </h3>
        </div>
        {canWrite && isOpen && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={openAdd}
            className="text-xs h-7 gap-1"
          >
            <Plus className="size-3.5" />
            {t('addContainerButton')}
          </Button>
        )}
      </div>

      {containers.length === 0 ? (
        <div className="py-6 border border-dashed rounded-lg text-center text-xs text-muted-foreground">
          {t('noContainers')}
        </div>
      ) : (
        <div className="border rounded-md overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-muted/50 border-b text-muted-foreground font-medium">
              <tr>
                <th className="py-2 px-3 text-start">{t('tableNumber')}</th>
                <th className="py-2 px-3 text-start">{t('tableType')}</th>
                <th className="py-2 px-3 text-start">{t('tableSeal')}</th>
                <th className="py-2 px-3 text-end">{t('tableWeight')}</th>
                <th className="py-2 px-3 text-start">{t('tableDemurrage')}</th>
                <th className="py-2 px-3 text-start">{t('tableNotes')}</th>
                {canWrite && isOpen && (
                  <th className="py-2 px-3 text-end w-20">{t('tableActions')}</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {containers.map((c) => {
                const meta = parseContainerNotes(c.notes);
                const demurrage = calculateDemurrageStatus(
                  arrivedOn,
                  meta.freeTimeDays ?? 15,
                  meta.returnedAt,
                  meta.dailyRate,
                  meta.currency
                );

                return (
                  <tr key={c.id} className="hover:bg-muted/20 transition-colors">
                    <td className="py-2 px-3 font-mono font-semibold text-foreground">
                      {c.container_no}
                    </td>
                    <td className="py-2 px-3 text-muted-foreground">{c.container_type || '—'}</td>
                    <td className="py-2 px-3 font-mono text-muted-foreground">{c.seal_no || '—'}</td>
                    <td className="py-2 px-3 text-end font-mono">
                      {c.weight_kg ? `${formatNumber(c.weight_kg, locale)} kg` : '—'}
                    </td>
                    <td className="py-2 px-3 text-start whitespace-nowrap">
                      {!arrivedOn ? (
                        <span className="text-muted-foreground italic text-[11px]">{t('statusAwaitingArrival')}</span>
                      ) : demurrage?.isReturned ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-muted text-muted-foreground border border-border">
                          <CheckCircle2 className="size-3 text-muted-foreground" />
                          <span>{t('statusReturned')}</span>
                          {demurrage.returnedAt && (
                            <span className="opacity-70">({formatDate(demurrage.returnedAt, 'short', locale)})</span>
                          )}
                        </span>
                      ) : demurrage?.isOverdue ? (
                        <div className="flex flex-col gap-0.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-destructive-subtle text-destructive-subtle-foreground border border-destructive/20">
                            <AlertCircle className="size-3" />
                            <span>{t('statusOverdue', { days: Math.abs(demurrage.daysRemaining) })}</span>
                          </span>
                          {demurrage.estimatedPenalty && (
                            <span className="text-[10px] text-destructive-subtle-foreground/80 font-mono">
                              {t('estimatedPenalty', {
                                amount: formatNumber(demurrage.estimatedPenalty.totalAmount, locale),
                                currency: demurrage.estimatedPenalty.currency,
                              })}
                            </span>
                          )}
                        </div>
                      ) : demurrage?.isExpiringSoon ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-warning-subtle text-warning-subtle-foreground border border-warning/20">
                          <Clock className="size-3" />
                          <span>{t('statusExpiringSoon', { days: demurrage.daysRemaining })}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-success-subtle text-success-subtle-foreground border border-success/20">
                          <CheckCircle2 className="size-3" />
                          <span>{t('statusDaysLeft', { days: demurrage?.daysRemaining ?? meta.freeTimeDays ?? 15 })}</span>
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-muted-foreground truncate max-w-[160px]">
                      {meta.textNotes || '—'}
                    </td>
                    {canWrite && isOpen && (
                      <td className="py-2 px-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-6 text-muted-foreground hover:text-foreground"
                            onClick={() => openEdit(c)}
                            title={tCommon('edit')}
                          >
                            <Edit2 className="size-3" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-6 text-muted-foreground hover:text-destructive"
                            onClick={() => setDeletingId(c.id)}
                            title={tCommon('delete')}
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>
              {editingContainer ? t('editDialogTitle') : t('addDialogTitle')}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-2.5 text-xs rounded bg-destructive-subtle text-destructive-subtle-foreground">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="container-no">{t('numberLabel')}</Label>
              <Input
                id="container-no"
                value={containerNo}
                onChange={(e) => setContainerNo(e.target.value.toUpperCase())}
                required
                placeholder={t('containerNoPlaceholder')}
                className="font-mono text-sm uppercase"
                autoFocus
              />
              {!isStandard && (
                <div className="flex items-center gap-1.5 text-xs text-warning-subtle-foreground bg-warning-subtle p-2 rounded">
                  <AlertTriangle className="size-3.5 shrink-0" />
                  <span>{t('nonStandardWarning')}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="container-type">{t('typeLabel')}</Label>
                <select
                  id="container-type"
                  value={containerType}
                  onChange={(e) => setContainerType(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {COMMON_CONTAINER_TYPES.map((ct) => (
                    <option key={ct.value} value={ct.value}>
                      {ct.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="seal-no">{t('sealLabel')}</Label>
                <Input
                  id="seal-no"
                  value={sealNo}
                  onChange={(e) => setSealNo(e.target.value)}
                  placeholder={t('sealNoPlaceholder')}
                  className="font-mono text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="weight-kg">{t('weightLabel')}</Label>
              <Input
                id="weight-kg"
                type="number"
                step="0.01"
                min="0"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="24500"
                className="font-mono text-sm"
              />
            </div>

            {/* Demurrage & Free-Time Settings */}
            <div className="rounded-lg border border-border p-3 space-y-2.5 bg-muted/20">
              <div className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>{t('tableDemurrage')}</span>
                <span className="text-[10px] font-normal text-muted-foreground">{t('freeTimeHelp')}</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <Label htmlFor="free-time" className="text-xs">{t('freeTimeLabel')}</Label>
                  <Input
                    id="free-time"
                    type="number"
                    min="1"
                    max="90"
                    value={freeTimeDays}
                    onChange={(e) => setFreeTimeDays(e.target.value)}
                    className="font-mono text-xs h-8"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="returned-at" className="text-xs">{t('returnedAtLabel')}</Label>
                  <Input
                    id="returned-at"
                    type="date"
                    value={returnedAt}
                    onChange={(e) => setReturnedAt(e.target.value)}
                    className="text-xs h-8"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2 space-y-1">
                  <Label htmlFor="daily-rate" className="text-xs">{t('dailyRateLabel')}</Label>
                  <Input
                    id="daily-rate"
                    type="number"
                    step="0.01"
                    min="0"
                    value={dailyRate}
                    onChange={(e) => setDailyRate(e.target.value)}
                    placeholder="35"
                    className="font-mono text-xs h-8"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="rate-currency" className="text-xs">{t('currencyLabel')}</Label>
                  <select
                    id="rate-currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="DZD">DZD (DA)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="container-notes">{t('notesLabel')}</Label>
              <Input
                id="container-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('notesPlaceholder')}
                className="text-sm"
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={loading}
              >
                {tCommon('cancel')}
              </Button>
              <Button type="submit" disabled={loading || !containerNo.trim()}>
                {loading ? tCommon('loading') : tCommon('save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingId)}
        onOpenChange={(op) => !op && setDeletingId(null)}
        title={t('deleteDialogTitle')}
        description={t('deleteDialogDescription')}
        confirmLabel={tCommon('delete')}
        cancelLabel={tCommon('cancel')}
        destructive
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
