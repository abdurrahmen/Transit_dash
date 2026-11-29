'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ROLES, type RoleKey } from '@/lib/domain/roles';
import { setMemberRolesAction, deactivateMemberAction, reactivateMemberAction } from '../actions';
import { useErrorMessage } from '@/lib/use-error-message';

interface MemberDetailClientProps {
  membershipId: string;
  initialRoles: RoleKey[];
  canManageRoles: boolean;
  canDeactivate: boolean;
  status: 'active' | 'deactivated';
}

export function MemberDetailClient({
  membershipId,
  initialRoles,
  canManageRoles,
  canDeactivate,
  status,
}: MemberDetailClientProps) {
  const t = useTranslations('team');
  const tRoles = useTranslations('team.roles');
  const tDesc = useTranslations('team.roleDescriptions');
  const tVal = useTranslations('validation');
  const tCommon = useTranslations('common');
  const getErrorMessage = useErrorMessage();
  const router = useRouter();

  const [roles, setRoles] = useState<RoleKey[]>(initialRoles);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [roleSuccess, setRoleSuccess] = useState<boolean>(false);
  const [isSavingRoles, setIsSavingRoles] = useState<boolean>(false);

  const [actionError, setActionError] = useState<string | null>(null);
  const [showDeactivateDialog, setShowDeactivateDialog] = useState<boolean>(false);
  const [showReactivateDialog, setShowReactivateDialog] = useState<boolean>(false);
  const [isTogglingStatus, setIsTogglingStatus] = useState<boolean>(false);

  const handleRoleToggle = (role: RoleKey, checked: boolean) => {
    setRoleError(null);
    setRoleSuccess(false);
    if (checked) {
      setRoles((prev) => [...prev, role]);
    } else {
      setRoles((prev) => prev.filter((r) => r !== role));
    }
  };

  const handleSaveRoles = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoleError(null);
    setRoleSuccess(false);

    if (roles.length === 0) {
      setRoleError(tVal('roles_required'));
      return;
    }

    setIsSavingRoles(true);
    const result = await setMemberRolesAction(membershipId, roles);
    setIsSavingRoles(false);

    if (!result.ok) {
      setRoleError(getErrorMessage(result.error));
    } else {
      setRoleSuccess(true);
      router.refresh();
    }
  };

  const handleDeactivate = async () => {
    setActionError(null);
    setIsTogglingStatus(true);
    const result = await deactivateMemberAction(membershipId);
    setIsTogglingStatus(false);
    setShowDeactivateDialog(false);

    if (!result.ok) {
      setActionError(getErrorMessage(result.error));
    } else {
      router.refresh();
    }
  };

  const handleReactivate = async () => {
    setActionError(null);
    setIsTogglingStatus(true);
    const result = await reactivateMemberAction(membershipId);
    setIsTogglingStatus(false);
    setShowReactivateDialog(false);

    if (!result.ok) {
      setActionError(getErrorMessage(result.error));
    } else {
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      {actionError && (
        <Alert variant="destructive">
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      )}

      {/* Roles Form Card */}
      <div className="rounded-lg border bg-card p-6 shadow-sm">
        <div className="mb-4">
          <h2 className="text-lg font-semibold tracking-tight">{t('member.rolesTitle')}</h2>
          <p className="text-sm text-muted-foreground">{t('member.rolesDesc')}</p>
        </div>

        {roleError && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{roleError}</AlertDescription>
          </Alert>
        )}

        {roleSuccess && (
          <Alert className="mb-4 border-success/30 bg-success-subtle text-success-subtle-foreground">
            <AlertDescription>{t('status.accepted')}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSaveRoles} className="space-y-4">
          <div className="grid gap-3">
            {ROLES.map((roleKey) => {
              const isChecked = roles.includes(roleKey);
              const label = tRoles(roleKey);
              const desc = tDesc(roleKey);

              return (
                <label
                  key={roleKey}
                  className={`flex items-start gap-3 rounded-md border p-3 transition-colors ${
                    canManageRoles ? 'cursor-pointer hover:bg-muted/50' : 'cursor-default opacity-80'
                  }`}
                >
                  <Checkbox
                    checked={isChecked}
                    disabled={!canManageRoles || isSavingRoles}
                    onCheckedChange={(checked) => handleRoleToggle(roleKey, !!checked)}
                    className="mt-1"
                  />
                  <div className="space-y-1">
                    <p className="text-sm font-medium leading-none">{label}</p>
                    <p className="text-xs text-muted-foreground">{desc}</p>
                  </div>
                </label>
              );
            })}
          </div>

          {canManageRoles && (
            <div className="pt-2">
              <Button type="submit" disabled={isSavingRoles || roles.length === 0}>
                {isSavingRoles ? '...' : t('member.saveRoles')}
              </Button>
            </div>
          )}
        </form>
      </div>

      {/* Access / Status Card */}
      {canDeactivate && (
        <div className="rounded-lg border bg-card p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">{t('member.accessTitle')}</h2>
              <p className="text-sm text-muted-foreground">
                {status === 'active'
                  ? t('deactivateConfirmDesc')
                  : t('reactivateConfirmDesc')}
              </p>
            </div>

            <div>
              {status === 'active' ? (
                <Button
                  variant="destructive"
                  onClick={() => setShowDeactivateDialog(true)}
                  disabled={isTogglingStatus}
                >
                  {t('member.deactivate')}
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => setShowReactivateDialog(true)}
                  disabled={isTogglingStatus}
                >
                  {t('member.reactivate')}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Deactivate Dialog */}
      <ConfirmDialog
        open={showDeactivateDialog}
        onOpenChange={setShowDeactivateDialog}
        title={t('deactivateConfirmTitle')}
        description={t('deactivateConfirmDesc')}
        confirmLabel={t('member.deactivate')}
        cancelLabel={tCommon('cancel')}
        destructive
        onConfirm={handleDeactivate}
        loading={isTogglingStatus}
      />

      {/* Confirm Reactivate Dialog */}
      <ConfirmDialog
        open={showReactivateDialog}
        onOpenChange={setShowReactivateDialog}
        title={t('reactivateConfirmTitle')}
        description={t('reactivateConfirmDesc')}
        confirmLabel={t('member.reactivate')}
        cancelLabel={tCommon('cancel')}
        onConfirm={handleReactivate}
        loading={isTogglingStatus}
      />
    </div>
  );
}
