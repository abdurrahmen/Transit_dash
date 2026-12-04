'use client';

import React, { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { UserCheck } from 'lucide-react';
import { upsertDelegateAction } from './actions';
import { useErrorMessage } from '@/lib/use-error-message';
import { todayDz } from '@/lib/format';

interface MemberOption {
  id: string;
  name: string;
}

interface DelegateDialogProps {
  members: MemberOption[];
  delegateToEdit?: {
    id: string;
    membership_id: string;
    kind: 'licence_holder' | 'delegate';
    tasks: string[];
    customs_reference: string;
    declared_on: string;
    notes?: string | null;
    customs_notified_on?: string | null;
  };
  trigger?: React.ReactNode;
}

const DELEGATE_TASKS = [
  'sign_declarations',
  'present_goods',
  'other_formalities',
] as const;

export function DelegateDialog({ members, delegateToEdit, trigger }: DelegateDialogProps) {
  const t = useTranslations('team.delegates');
  const tTasks = useTranslations('team.delegates.tasks');
  const getErrorMessage = useErrorMessage();

  const [open, setOpen] = useState(false);
  const [membershipId, setMembershipId] = useState(delegateToEdit?.membership_id || members[0]?.id || '');
  const [kind, setKind] = useState<'licence_holder' | 'delegate'>(delegateToEdit?.kind || 'delegate');
  const [tasks, setTasks] = useState<string[]>(delegateToEdit?.tasks || ['sign_declarations']);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleTaskToggle = (task: string) => {
    setTasks((prev) =>
      prev.includes(task) ? prev.filter((t) => t !== task) : [...prev, task]
    );
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.set('membership_id', membershipId);
    formData.set('kind', kind);
    formData.delete('tasks');
    tasks.forEach((task) => formData.append('tasks', task));
    if (delegateToEdit) {
      formData.set('delegate_id', delegateToEdit.id);
    }

    startTransition(async () => {
      const res = await upsertDelegateAction(formData);
      if (!res.ok) {
        const msg = getErrorMessage(res.error);
        setError(msg);
        toast.error(msg);
      } else {
        toast.success(delegateToEdit ? t('editDelegate') : t('addDelegate'));
        setOpen(false);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="sm" className="flex items-center gap-2">
            <UserCheck className="size-4" />
            <span>{t('addDelegate')}</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{delegateToEdit ? t('editDelegate') : t('addDelegate')}</DialogTitle>
          <DialogDescription>
            Conformément aux articles 11 à 14 du Décret exécutif 10-288 régissant la profession de commissionnaire en douane.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {!delegateToEdit && (
            <div className="space-y-2">
              <Label className="text-xs font-semibold">{t('member')}</Label>
              <Select value={membershipId} onValueChange={setMembershipId} disabled={isPending}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label className="text-xs font-semibold">{t('kindLabel')}</Label>
            <Select
              value={kind}
              onValueChange={(v) => setKind(v as 'licence_holder' | 'delegate')}
              disabled={isPending}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="licence_holder">{t('licence_holder')}</SelectItem>
                <SelectItem value="delegate">{t('delegate')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-semibold">{t('tasksLabel')}</Label>
            <div className="space-y-2 pt-1">
              {DELEGATE_TASKS.map((task) => {
                const checked = tasks.includes(task);
                return (
                  <div
                    key={task}
                    onClick={() => handleTaskToggle(task)}
                    className="flex items-center gap-2 rounded-md border border-border p-2.5 cursor-pointer hover:bg-muted/50 transition-colors"
                  >
                    <Checkbox
                      id={`task-${task}`}
                      checked={checked}
                      onCheckedChange={() => handleTaskToggle(task)}
                    />
                    <label
                      htmlFor={`task-${task}`}
                      className="text-xs font-medium cursor-pointer select-none"
                    >
                      {tTasks(task)}
                    </label>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="customs_reference" className="text-xs font-semibold">
                {t('refLabel')}
              </Label>
              <Input
                id="customs_reference"
                name="customs_reference"
                type="text"
                required
                defaultValue={delegateToEdit?.customs_reference || ''}
                placeholder={t('referencePlaceholder')}
                disabled={isPending}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="declared_on" className="text-xs font-semibold">
                {t('declaredLabel')}
              </Label>
              <Input
                id="declared_on"
                name="declared_on"
                type="date"
                required
                defaultValue={delegateToEdit?.declared_on || todayDz()}
                disabled={isPending}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes" className="text-xs font-semibold">
              {t('notesLabel')}
            </Label>
            <Input
              id="notes"
              name="notes"
              type="text"
              defaultValue={delegateToEdit?.notes || ''}
              disabled={isPending}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={isPending || tasks.length === 0}>
              {isPending ? '...' : delegateToEdit ? 'Enregistrer' : 'Valider'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
