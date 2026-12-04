'use client';

import React, { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  createDocumentTypeAction,
  updateDocumentTypeAction,
  archiveDocumentTypeAction,
  restoreDocumentTypeAction,
  reorderDocumentTypeAction,
} from './actions';
import { useErrorMessage } from '@/lib/use-error-message';
import type { DocTypeItem } from './families-editor';

interface DocumentTypesTableProps {
  documentTypes: DocTypeItem[];
}

export function DocumentTypesTable({
  documentTypes,
}: DocumentTypesTableProps) {
  const t = useTranslations('checklists.documentTypes');
  const tChecklists = useTranslations('checklists');
  const tCommon = useTranslations('common');
  const tErr = useErrorMessage();
  const [isPending, startTransition] = useTransition();

  // Create Dialog
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newScope, setNewScope] = useState<'file' | 'client'>('file');
  const [createError, setCreateError] = useState<string | null>(null);

  // Edit Dialog
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingType, setEditingType] = useState<DocTypeItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  // Archive / Restore Confirm
  const [archiveTargetId, setArchiveTargetId] = useState<string | null>(null);
  const [restoreTargetId, setRestoreTargetId] = useState<string | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    startTransition(async () => {
      const res = await createDocumentTypeAction({
        name: newName,
        scope: newScope,
      });

      if (!res.ok) {
        setCreateError(tErr(res.error));
      } else {
        setCreateDialogOpen(false);
        setNewName('');
        setNewScope('file');
      }
    });
  };

  const openEdit = (dt: DocTypeItem) => {
    setEditingType(dt);
    setEditName(dt.name);
    setEditError(null);
    setEditDialogOpen(true);
  };

  const handleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingType) return;
    setEditError(null);

    startTransition(async () => {
      const res = await updateDocumentTypeAction({
        id: editingType.id,
        name: editName,
      });

      if (!res.ok) {
        setEditError(tErr(res.error));
      } else {
        setEditDialogOpen(false);
      }
    });
  };

  const handleReorder = (id: string, direction: 'up' | 'down') => {
    startTransition(async () => {
      await reorderDocumentTypeAction(id, direction);
    });
  };

  const handleArchive = () => {
    if (!archiveTargetId) return;
    startTransition(async () => {
      await archiveDocumentTypeAction(archiveTargetId);
      setArchiveTargetId(null);
    });
  };

  const handleRestore = () => {
    if (!restoreTargetId) return;
    startTransition(async () => {
      await restoreDocumentTypeAction(restoreTargetId);
      setRestoreTargetId(null);
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold">{t('title')}</h3>
        <Button size="sm" onClick={() => setCreateDialogOpen(true)}>
          {tChecklists('newDocumentType')}
        </Button>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16 text-center">{t('position')}</TableHead>
              <TableHead>{t('name')}</TableHead>
              <TableHead>{t('scope')}</TableHead>
              <TableHead>{t('status')}</TableHead>
              <TableHead className="text-end">{tCommon('actionsColumn')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {documentTypes.map((dt, idx) => {
              const isArchived = Boolean(dt.archived_at);
              const isFirst = idx === 0;
              const isLast = idx === documentTypes.length - 1;

              return (
                <TableRow key={dt.id}>
                  <TableCell className="text-center font-mono text-xs text-muted-foreground">
                    <div className="flex items-center justify-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        disabled={isFirst || isPending}
                        onClick={() => handleReorder(dt.id, 'up')}
                        title={t('moveUp')}
                        aria-label={t('moveUp')}
                      >
                        ▲
                      </Button>
                      <span>{dt.sort}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        disabled={isLast || isPending}
                        onClick={() => handleReorder(dt.id, 'down')}
                        title={t('moveDown')}
                        aria-label={t('moveDown')}
                      >
                        ▼
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">
                    <button
                      type="button"
                      onClick={() => openEdit(dt)}
                      className="hover:underline text-start text-foreground"
                    >
                      {dt.name}
                    </button>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {dt.scope === 'file' ? t('scopeFile') : t('scopeClient')}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {isArchived ? (
                      <Badge variant="secondary">{t('archived')}</Badge>
                    ) : (
                      <Badge variant="outline">
                        {t('active')}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-end">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(dt)}
                        disabled={isPending}
                      >
                        Modifier
                      </Button>
                      {isArchived ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setRestoreTargetId(dt.id)}
                          disabled={isPending}
                        >
                          {t('restoreAction')}
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setArchiveTargetId(dt.id)}
                          disabled={isPending}
                        >
                          {t('archiveAction')}
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* New Document Type Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle>{tChecklists('newDocumentType')}</DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {createError && (
                <div className="rounded-md border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                  {createError}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="new-doctype-name">
                  {t('name')} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="new-doctype-name"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={t('namePlaceholder')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="new-doctype-scope">{t('scope')}</Label>
                <Select
                  value={newScope}
                  onValueChange={(val) => setNewScope(val as 'file' | 'client')}
                >
                  <SelectTrigger id="new-doctype-scope">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="file">{t('scopeFile')}</SelectItem>
                    <SelectItem value="client">{t('scopeClient')}</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">{t('scopeLockedHint')}</p>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateDialogOpen(false)}
                disabled={isPending}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={isPending}>
                {t('save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Document Type Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleEdit}>
            <DialogHeader>
              <DialogTitle>{t('editTitle')}</DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {editError && (
                <div className="rounded-md border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                  {editError}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="edit-doctype-name">
                  {t('name')} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="edit-doctype-name"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label>{t('scope')}</Label>
                <div className="text-sm font-medium">
                  {editingType?.scope === 'file' ? t('scopeFile') : t('scopeClient')}
                </div>
                <p className="text-xs text-muted-foreground">{t('scopeLockedHint')}</p>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditDialogOpen(false)}
                disabled={isPending}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={isPending}>
                Enregistrer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Archive / Restore Confirmation */}
      <ConfirmDialog
        open={Boolean(archiveTargetId)}
        onOpenChange={(open) => !open && setArchiveTargetId(null)}
        title={t('archiveConfirmTitle')}
        description={t('archiveConfirmDesc')}
        confirmLabel={t('archiveAction')}
        cancelLabel="Annuler"
        destructive
        onConfirm={handleArchive}
      />

      <ConfirmDialog
        open={Boolean(restoreTargetId)}
        onOpenChange={(open) => !open && setRestoreTargetId(null)}
        title={t('restoreConfirmTitle')}
        description={t('restoreConfirmDesc')}
        confirmLabel={t('restoreAction')}
        cancelLabel="Annuler"
        onConfirm={handleRestore}
      />
    </div>
  );
}
