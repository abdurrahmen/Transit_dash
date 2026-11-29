'use client';

import React, { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { UserPlus, Copy, Check, MessageSquare } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ROLES, ROLE_DECLARANT, type RoleKey } from '@/lib/domain/roles';
import { useErrorMessage } from '@/lib/use-error-message';
import { createInviteAction } from './actions';

export function InviteDialog() {
  const t = useTranslations('team');
  const tCommon = useTranslations('common');
  const errorMessage = useErrorMessage();

  const [open, setOpen] = useState(false);
  const [roles, setRoles] = useState<RoleKey[]>([ROLE_DECLARANT]);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const toggleRole = (role: RoleKey, checked: boolean) =>
    setRoles((prev) => (checked ? [...prev, role] : prev.filter((r) => r !== role)));

  const reset = () => {
    setInviteUrl(null);
    setCopied(false);
    setError(null);
    setRoles([ROLE_DECLARANT]);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.delete('role_keys');
    roles.forEach((role) => formData.append('role_keys', role));

    startTransition(async () => {
      const res = await createInviteAction(formData);
      if (!res.ok) {
        setError(errorMessage(res.error));
        return;
      }
      setInviteUrl(`${window.location.origin}/invite/${res.data.token}`);
    });
  };

  const handleCopy = async () => {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    toast.success(t('copied'));
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (!value) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlus className="size-4" />
          {t('inviteBtn')}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('inviteDialogTitle')}</DialogTitle>
          <DialogDescription>{t('inviteDialogDesc')}</DialogDescription>
        </DialogHeader>

        {inviteUrl ? (
          <div className="space-y-4">
            <Alert>
              <AlertDescription>{t('inviteSuccessNotice')}</AlertDescription>
            </Alert>
            <div className="space-y-2">
              <Label htmlFor="invite-url">{t('inviteLinkLabel')}</Label>
              <div className="flex items-center gap-2">
                <Input id="invite-url" readOnly value={inviteUrl} dir="ltr" className="font-mono text-xs" />
                <Button type="button" size="icon" variant="outline" onClick={handleCopy} aria-label={t('copyLink')}>
                  {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                </Button>
              </div>
            </div>
            <DialogFooter>
              <Button asChild variant="outline">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(t('whatsappText', { url: inviteUrl }))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageSquare className="size-4" />
                  {t('shareWhatsApp')}
                </a>
              </Button>
              <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
                {tCommon('close')}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">{t('rolesLabel')}</legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {ROLES.map((role) => (
                  <label
                    key={role}
                    className="flex items-center gap-2 rounded-md border border-border p-2.5 text-sm cursor-pointer hover:bg-muted/50"
                  >
                    <Checkbox
                      checked={roles.includes(role)}
                      onCheckedChange={(checked) => toggleRole(role, checked === true)}
                    />
                    {t(`roles.${role}`)}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="space-y-2">
              <Label htmlFor="invite-email">{t('inviteEmailLabel')}</Label>
              <Input id="invite-email" name="email" type="email" dir="ltr" disabled={isPending} aria-describedby="invite-email-hint" />
              <p id="invite-email-hint" className="text-xs text-muted-foreground">
                {t('inviteEmailHint')}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="invite-expires">{t('expiresIn')}</Label>
              <Input id="invite-expires" name="expires_in_days" type="number" min={1} max={30} defaultValue={7} disabled={isPending} />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {tCommon('cancel')}
              </Button>
              <Button type="submit" disabled={isPending || roles.length === 0}>
                {isPending ? tCommon('loading') : t('createInviteBtn')}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
