'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Plus, Edit2, Trash2, AlertTriangle, Box } from 'lucide-react';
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
import { isStandardContainerNumber, COMMON_CONTAINER_TYPES } from '@/lib/domain/container';
import { formatNumber } from '@/lib/format';
import type { Database } from '@/types/database';

export type ContainerRow = Database['public']['Tables']['file_containers']['Row'];

interface ContainersManagerProps {
  fileId: string;
  containers: ContainerRow[];
  canWrite: boolean;
  isOpen: boolean;
  onAdd: (data: {
    containerNo: string;
    containerType?: string;
    sealNo?: string;
    weightKg?: number;
    notes?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  onUpdate: (
    id: string,
    data: {
      containerNo: string;
      containerType?: string;
      sealNo?: string;
      weightKg?: number;
      notes?: string;
    }
  ) => Promise<{ success: boolean; error?: string }>;
  onDelete: (id: string) => Promise<{ success: boolean; error?: string }>;
}

export function ContainersManager({
  containers,
  canWrite,
  isOpen,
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
    setError(null);
    setDialogOpen(true);
  };

  const openEdit = (c: ContainerRow) => {
    setEditingContainer(c);
    setContainerNo(c.container_no);
    setContainerType(c.container_type || '');
    setSealNo(c.seal_no || '');
    setWeightKg(c.weight_kg ? String(c.weight_kg) : '');
    setNotes(c.notes || '');
    setError(null);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!containerNo.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const payload = {
        containerNo: containerNo.trim().toUpperCase(),
        containerType: containerType || undefined,
        sealNo: sealNo.trim() || undefined,
        weightKg: weightKg ? parseFloat(weightKg) : undefined,
        notes: notes.trim() || undefined,
      };

      const res = editingContainer
        ? await onUpdate(editingContainer.id, payload)
        : await onAdd(payload);

      if (res.success) {
        setDialogOpen(false);
      } else if (res.error) {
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
                <th className="py-2 px-3 text-start">{t('tableNotes')}</th>
                {canWrite && isOpen && (
                  <th className="py-2 px-3 text-end w-20">{t('tableActions')}</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {containers.map((c) => (
                <tr key={c.id} className="hover:bg-muted/20 transition-colors">
                  <td className="py-2 px-3 font-mono font-semibold text-foreground">
                    {c.container_no}
                  </td>
                  <td className="py-2 px-3 text-muted-foreground">{c.container_type || '—'}</td>
                  <td className="py-2 px-3 font-mono text-muted-foreground">{c.seal_no || '—'}</td>
                  <td className="py-2 px-3 text-end font-mono">
                    {c.weight_kg ? `${formatNumber(c.weight_kg, locale)} kg` : '—'}
                  </td>
                  <td className="py-2 px-3 text-muted-foreground truncate max-w-[180px]">
                    {c.notes || '—'}
                  </td>
                  {canWrite && isOpen && (
                    <td className="py-2 px-3 text-end space-x-1 rtl:space-x-reverse">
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
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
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
                placeholder="MSCU1234567"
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
                  placeholder="SL-9988..."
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
