'use client';

import React, { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  createProductFamilyAction,
  updateProductFamilyAction,
  archiveProductFamilyAction,
  restoreProductFamilyAction,
  setRequirementAction,
} from './actions';
import { useErrorMessage } from '@/lib/use-error-message';
import { cn } from '@/lib/utils';

export interface ProductFamilyItem {
  id: string;
  name: string;
  description: string | null;
  archived_at: string | null;
  required_count?: number;
}

export interface DocTypeItem {
  id: string;
  name: string;
  scope: 'file' | 'client';
  sort: number;
  archived_at: string | null;
}

export interface MatrixMap {
  [familyId: string]: {
    [docTypeId: string]: boolean; // true = required, false = optional, undefined = not_used
  };
}

interface FamiliesEditorProps {
  families: ProductFamilyItem[];
  documentTypes: DocTypeItem[];
  matrix: MatrixMap;
}

export function FamiliesEditor({
  families,
  documentTypes,
  matrix,
}: FamiliesEditorProps) {
  const t = useTranslations('checklists.families');
  const tDocTypes = useTranslations('checklists.documentTypes');
  const tChecklists = useTranslations('checklists');
  const tCommon = useTranslations('common');
  const tErr = useErrorMessage();
  const [isPending, startTransition] = useTransition();

  const [selectedFamilyId, setSelectedFamilyId] = useState<string>(
    families[0]?.id || '',
  );

  const selectedFamily = families.find((f) => f.id === selectedFamilyId) || families[0];

  const [editName, setEditName] = useState(selectedFamily?.name || '');
  const [editDesc, setEditDesc] = useState(selectedFamily?.description || '');
  const [currentFamilyId, setCurrentFamilyId] = useState(selectedFamily?.id);

  // Sync state if selectedFamily changes
  if (selectedFamily && selectedFamily.id !== currentFamilyId) {
    setCurrentFamilyId(selectedFamily.id);
    setEditName(selectedFamily.name);
    setEditDesc(selectedFamily.description || '');
  }

  // Create Dialog
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newFamilyName, setNewFamilyName] = useState('');
  const [newFamilyDesc, setNewFamilyDesc] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  // Archive / Restore Confirm
  const [archiveConfirmOpen, setArchiveConfirmOpen] = useState(false);
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const activeDocTypes = documentTypes.filter((d) => !d.archived_at);
  const fileDocTypes = activeDocTypes.filter((d) => d.scope === 'file');
  const clientDocTypes = activeDocTypes.filter((d) => d.scope === 'client');

  const handleSelect = (family: ProductFamilyItem) => {
    setSelectedFamilyId(family.id);
    setEditName(family.name);
    setEditDesc(family.description || '');
    setActionMessage(null);
  };

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFamily) return;

    setActionMessage(null);
    startTransition(async () => {
      const res = await updateProductFamilyAction(selectedFamily.id, {
        name: editName,
        description: editDesc,
      });
      if (!res.ok) {
        setActionMessage(tErr(res.error));
      } else {
        setActionMessage(t('savedToast'));
      }
    });
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    startTransition(async () => {
      const res = await createProductFamilyAction({
        name: newFamilyName,
        description: newFamilyDesc,
      });
      if (!res.ok) {
        setCreateError(tErr(res.error));
      } else {
        setCreateDialogOpen(false);
        setNewFamilyName('');
        setNewFamilyDesc('');
        setSelectedFamilyId(res.data.id);
      }
    });
  };

  const handleArchive = () => {
    if (!selectedFamily) return;
    startTransition(async () => {
      await archiveProductFamilyAction(selectedFamily.id);
      setArchiveConfirmOpen(false);
    });
  };

  const handleRestore = () => {
    if (!selectedFamily) return;
    startTransition(async () => {
      await restoreProductFamilyAction(selectedFamily.id);
      setRestoreConfirmOpen(false);
    });
  };

  const handleToggleState = (
    docTypeId: string,
    targetState: 'not_used' | 'optional' | 'required',
  ) => {
    if (!selectedFamily) return;

    startTransition(async () => {
      await setRequirementAction({
        product_family_id: selectedFamily.id,
        document_type_id: docTypeId,
        state: targetState,
      });
    });
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
      {/* Sidebar: Families List */}
      <div className="md:col-span-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            {t('title')}
          </h3>
          <Button size="sm" onClick={() => setCreateDialogOpen(true)}>
            {tChecklists('newFamily')}
          </Button>
        </div>

        <div className="rounded-md border bg-card divide-y">
          {families.map((family) => {
            const isSelected = family.id === selectedFamily?.id;
            const isArchived = Boolean(family.archived_at);

            return (
              <button
                key={family.id}
                type="button"
                onClick={() => handleSelect(family)}
                className={cn(
                  'w-full text-start p-3 transition-colors hover:bg-muted/50 flex flex-col gap-1',
                  isSelected && 'bg-muted font-medium',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm">{family.name}</span>
                  {isArchived && (
                    <Badge variant="secondary" className="text-xs">
                      {t('archivedBadge')}
                    </Badge>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">
                  {t('requiredCount', { count: family.required_count ?? 0 })}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Editor: Selected Family */}
      <div className="md:col-span-8 space-y-6">
        {selectedFamily ? (
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-lg">{selectedFamily.name}</CardTitle>
                  {selectedFamily.archived_at && (
                    <Badge variant="secondary">{t('archivedBadge')}</Badge>
                  )}
                </div>
                <CardDescription>{t('editorTitle')}</CardDescription>
              </div>

              <div className="flex items-center gap-2">
                {selectedFamily.archived_at ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setRestoreConfirmOpen(true)}
                    disabled={isPending}
                  >
                    {t('restoreAction')}
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setArchiveConfirmOpen(true)}
                    disabled={isPending}
                  >
                    {t('archiveAction')}
                  </Button>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-6">
              {actionMessage && (
                <div className="rounded-md bg-muted p-3 text-sm">
                  {actionMessage}
                </div>
              )}

              {/* Name & Description Form */}
              <form onSubmit={handleSaveDetails} className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="family-name">{t('name')}</Label>
                    <Input
                      id="family-name"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="family-desc">{t('description')}</Label>
                    <Input
                      id="family-desc"
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      placeholder={t('descriptionPlaceholder')}
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" size="sm" disabled={isPending}>
                    {t('save')}
                  </Button>
                </div>
              </form>

              {/* Notice */}
              <div className="rounded-md bg-muted/60 p-3 text-xs text-muted-foreground border">
                ℹ️ {t('noteNotice')}
              </div>

              {/* Document Requirements Table */}
              <div className="space-y-4">
                {/* File Scope Documents */}
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-muted-foreground">
                    {t('fileScopeHeader')}
                  </h4>
                  <div className="rounded-md border bg-card">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{tDocTypes('name')}</TableHead>
                          <TableHead className="text-end">{t('requirementColumn')}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {fileDocTypes.map((docType) => {
                          const stateVal = matrix[selectedFamily.id]?.[docType.id];
                          const currentState =
                            stateVal === undefined
                              ? 'not_used'
                              : stateVal === true
                                ? 'required'
                                : 'optional';

                          return (
                            <TableRow key={docType.id}>
                              <TableCell className="font-medium">
                                {docType.name}
                              </TableCell>
                              <TableCell className="text-end">
                                <div className="inline-flex rounded-md border p-0.5 bg-muted/40">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleState(docType.id, 'not_used')}
                                    disabled={isPending}
                                    className={cn(
                                      'px-2.5 py-1 text-xs font-medium rounded-sm transition-colors',
                                      currentState === 'not_used'
                                        ? 'bg-background shadow-xs text-foreground'
                                        : 'text-muted-foreground hover:text-foreground',
                                    )}
                                  >
                                    {t('stateNotUsed')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleState(docType.id, 'optional')}
                                    disabled={isPending}
                                    className={cn(
                                      'px-2.5 py-1 text-xs font-medium rounded-sm transition-colors',
                                      currentState === 'optional'
                                        ? 'bg-background shadow-xs text-foreground'
                                        : 'text-muted-foreground hover:text-foreground',
                                    )}
                                  >
                                    {t('stateOptional')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleState(docType.id, 'required')}
                                    disabled={isPending}
                                    className={cn(
                                      'px-2.5 py-1 text-xs font-medium rounded-sm transition-colors',
                                      currentState === 'required'
                                        ? 'bg-primary text-primary-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground',
                                    )}
                                  >
                                    {t('stateRequired')}
                                  </button>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {/* Client Scope Documents */}
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-muted-foreground">
                    {t('clientScopeHeader')}
                  </h4>
                  <div className="rounded-md border bg-card">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{tDocTypes('name')}</TableHead>
                          <TableHead className="text-end">{t('requirementColumn')}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {clientDocTypes.map((docType) => {
                          const stateVal = matrix[selectedFamily.id]?.[docType.id];
                          const currentState =
                            stateVal === undefined
                              ? 'not_used'
                              : stateVal === true
                                ? 'required'
                                : 'optional';

                          return (
                            <TableRow key={docType.id}>
                              <TableCell className="font-medium">
                                {docType.name}
                              </TableCell>
                              <TableCell className="text-end">
                                <div className="inline-flex rounded-md border p-0.5 bg-muted/40">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleState(docType.id, 'not_used')}
                                    disabled={isPending}
                                    className={cn(
                                      'px-2.5 py-1 text-xs font-medium rounded-sm transition-colors',
                                      currentState === 'not_used'
                                        ? 'bg-background shadow-xs text-foreground'
                                        : 'text-muted-foreground hover:text-foreground',
                                    )}
                                  >
                                    {t('stateNotUsed')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleState(docType.id, 'optional')}
                                    disabled={isPending}
                                    className={cn(
                                      'px-2.5 py-1 text-xs font-medium rounded-sm transition-colors',
                                      currentState === 'optional'
                                        ? 'bg-background shadow-xs text-foreground'
                                        : 'text-muted-foreground hover:text-foreground',
                                    )}
                                  >
                                    {t('stateOptional')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleState(docType.id, 'required')}
                                    disabled={isPending}
                                    className={cn(
                                      'px-2.5 py-1 text-xs font-medium rounded-sm transition-colors',
                                      currentState === 'required'
                                        ? 'bg-primary text-primary-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground',
                                    )}
                                  >
                                    {t('stateRequired')}
                                  </button>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="rounded-md border p-12 text-center text-sm text-muted-foreground">
            Sélectionnez une famille de produits
          </div>
        )}
      </div>

      {/* New Family Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle>{tChecklists('newFamily')}</DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {createError && (
                <div className="rounded-md border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                  {createError}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="new-family-name">
                  {t('name')} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="new-family-name"
                  required
                  value={newFamilyName}
                  onChange={(e) => setNewFamilyName(e.target.value)}
                  placeholder={t('namePlaceholder')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="new-family-desc">{t('description')}</Label>
                <Input
                  id="new-family-desc"
                  value={newFamilyDesc}
                  onChange={(e) => setNewFamilyDesc(e.target.value)}
                  placeholder={tCommon('optional')}
                />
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
                Créer la famille
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Archive / Restore Confirmation */}
      <ConfirmDialog
        open={archiveConfirmOpen}
        onOpenChange={setArchiveConfirmOpen}
        title={t('archiveConfirmTitle')}
        description={t('archiveConfirmDesc')}
        confirmLabel={t('archiveAction')}
        cancelLabel="Annuler"
        destructive
        onConfirm={handleArchive}
      />

      <ConfirmDialog
        open={restoreConfirmOpen}
        onOpenChange={setRestoreConfirmOpen}
        title={t('restoreConfirmTitle')}
        description={t('restoreConfirmDesc')}
        confirmLabel={t('restoreAction')}
        cancelLabel="Annuler"
        onConfirm={handleRestore}
      />
    </div>
  );
}
