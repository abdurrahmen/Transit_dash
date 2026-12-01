'use client';

import React, { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PhoneField } from '@/components/ui/phone-field';
import { Checkbox } from '@/components/ui/checkbox';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { upsertContactAction, deleteContactAction } from '../actions';
import { useErrorMessage } from '@/lib/use-error-message';

export interface ClientContact {
  id: string;
  client_id: string;
  full_name: string;
  job_title: string | null;
  phone: string | null;
  email: string | null;
  is_primary: boolean;
  notes: string | null;
}

interface ContactsManagerProps {
  clientId: string;
  contacts: ClientContact[];
  canWrite: boolean;
}

export function ContactsManager({
  clientId,
  contacts,
  canWrite,
}: ContactsManagerProps) {
  const t = useTranslations('clients.contacts');
  const tCommon = useTranslations('common');
  const tErr = useErrorMessage();
  const [isPending, startTransition] = useTransition();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<ClientContact | null>(null);

  const [fullName, setFullName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const openCreateDialog = () => {
    setEditingContact(null);
    setFullName('');
    setJobTitle('');
    setPhone('');
    setEmail('');
    setIsPrimary(contacts.length === 0);
    setNotes('');
    setFormError(null);
    setDialogOpen(true);
  };

  const openEditDialog = (c: ClientContact) => {
    setEditingContact(c);
    setFullName(c.full_name);
    setJobTitle(c.job_title || '');
    setPhone(c.phone || '');
    setEmail(c.email || '');
    setIsPrimary(c.is_primary);
    setNotes(c.notes || '');
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    startTransition(async () => {
      const res = await upsertContactAction({
        id: editingContact?.id,
        client_id: clientId,
        full_name: fullName,
        job_title: jobTitle || undefined,
        phone: phone || undefined,
        email: email || undefined,
        is_primary: isPrimary,
        notes: notes || undefined,
      });

      if (!res.ok) {
        setFormError(res.error);
      } else {
        setDialogOpen(false);
      }
    });
  };

  const handleDelete = () => {
    if (!deleteConfirmId) return;

    startTransition(async () => {
      const res = await deleteContactAction(deleteConfirmId, clientId);
      if (!res.ok) {
        setFormError(res.error);
      }
      setDeleteConfirmId(null);
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold">{t('title')}</h3>
        {canWrite && (
          <Button size="sm" onClick={openCreateDialog}>
            {t('addContact')}
          </Button>
        )}
      </div>

      {contacts.length === 0 ? (
        <div className="rounded-md border p-8 text-center text-sm text-muted-foreground bg-card">
          {t('empty')}
        </div>
      ) : (
        <div className="rounded-md border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('name')}</TableHead>
                <TableHead>{t('jobTitle')}</TableHead>
                <TableHead>{t('phone')}</TableHead>
                <TableHead>{t('email')}</TableHead>
                <TableHead>{t('notes')}</TableHead>
                {canWrite && <TableHead className="text-end">{tCommon('actionsColumn')}</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {contacts.map((contact) => (
                <TableRow key={contact.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <span>{contact.full_name}</span>
                      {contact.is_primary && (
                        <Badge variant="outline" className="text-xs">
                          {t('primaryBadge')}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{contact.job_title || '—'}</TableCell>
                  <TableCell dir="ltr" className="text-start font-mono text-xs">
                    {contact.phone || '—'}
                  </TableCell>
                  <TableCell>{contact.email || '—'}</TableCell>
                  <TableCell className="text-muted-foreground text-xs max-w-xs truncate">
                    {contact.notes || '—'}
                  </TableCell>
                  {canWrite && (
                    <TableCell className="text-end">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditDialog(contact)}
                          disabled={isPending}
                        >
                          {t('editContact')}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleteConfirmId(contact.id)}
                          disabled={isPending}
                        >
                          {t('deleteAction')}
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle>
                {editingContact ? t('editContact') : t('addContact')}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {formError && (
                <div className="rounded-md border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                  {tErr(formError)}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="contact-name">
                  {t('name')} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="contact-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t('namePlaceholder')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact-job">{t('jobTitle')}</Label>
                <Input
                  id="contact-job"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder={t('rolePlaceholder')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact-phone">{t('phone')}</Label>
                <PhoneField
                  id="contact-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact-email">{t('email')}</Label>
                <Input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('emailPlaceholder')}
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <Checkbox
                  id="contact-primary"
                  checked={isPrimary}
                  onCheckedChange={(checked) => setIsPrimary(Boolean(checked))}
                />
                <Label htmlFor="contact-primary" className="cursor-pointer text-sm font-normal">
                  {t('isPrimary')}
                </Label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact-notes">{t('notes')}</Label>
                <Input
                  id="contact-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t('notesPlaceholder')}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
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

      {/* Delete confirmation dialog */}
      <ConfirmDialog
        open={Boolean(deleteConfirmId)}
        onOpenChange={(open) => !open && setDeleteConfirmId(null)}
        title={t('deleteConfirmTitle')}
        description={t('deleteConfirmDesc')}
        confirmLabel={t('deleteAction')}
        cancelLabel="Annuler"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
