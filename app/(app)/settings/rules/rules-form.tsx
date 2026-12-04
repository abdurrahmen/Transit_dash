'use client';

import React, { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  DEFAULT_BUSINESS_RULES,
  type BusinessRules,
  type BusinessRuleKey,
} from '@/lib/domain/rules';
import { updateBusinessRulesAction } from './actions';
import { formatDate } from '@/lib/format/dates';
import { useErrorMessage } from '@/lib/use-error-message';

export interface RuleMeta {
  updatedAt?: string | null;
  updatedByName?: string | null;
}

interface RulesFormProps {
  initialRules: BusinessRules;
  rulesMeta: Record<string, RuleMeta>;
}

export function RulesForm({ initialRules, rulesMeta }: RulesFormProps) {
  const t = useTranslations('rules');
  const tErr = useErrorMessage();
  const [isPending, startTransition] = useTransition();

  const [rules, setRules] = useState<BusinessRules>(initialRules);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // BAD confirmation dialog
  const [confirmBadOpen, setConfirmBadOpen] = useState(false);

  const updateRule = <K extends BusinessRuleKey>(key: K, value: BusinessRules[K]) => {
    setRules((prev) => ({ ...prev, [key]: value }));
  };

  const handleBadSwitchChange = (checked: boolean) => {
    if (!checked) {
      // User is turning off BAD
      setConfirmBadOpen(true);
    } else {
      updateRule('bad_required_before_declaration', true);
    }
  };

  const handleConfirmTurnOffBad = () => {
    updateRule('bad_required_before_declaration', false);
    setConfirmBadOpen(false);
  };

  const handleCancelTurnOffBad = () => {
    // Keep it on
    updateRule('bad_required_before_declaration', true);
    setConfirmBadOpen(false);
  };

  const resetField = <K extends BusinessRuleKey>(key: K) => {
    updateRule(key, DEFAULT_BUSINESS_RULES[key]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    startTransition(async () => {
      const res = await updateBusinessRulesAction(rules);
      if (!res.ok) {
        setStatusMessage({ type: 'error', text: tErr(res.error) });
      } else {
        setStatusMessage({ type: 'success', text: t('savedToast') });
      }
    });
  };

  const renderMetaAndReset = (key: BusinessRuleKey) => {
    const isDifferent = rules[key] !== DEFAULT_BUSINESS_RULES[key];
    const meta = rulesMeta[key];
    const hasAudit = meta?.updatedAt && meta?.updatedByName;

    return (
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
        <div>
          {hasAudit ? (
            <span>
              {t('changedBy', {
                name: meta.updatedByName || '',
                date: formatDate(meta.updatedAt || '', 'short'),
              })}
            </span>
          ) : (
            <span>&nbsp;</span>
          )}
        </div>
        {isDifferent && (
          <button
            type="button"
            onClick={() => resetField(key)}
            className="text-primary hover:underline font-medium"
          >
            {t('resetToDefault')}
          </button>
        )}
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      {/* Warning banner */}
      <Alert className="border-border bg-card">
        <AlertDescription className="text-sm">
          ⚠️ {t('warningBanner')}
        </AlertDescription>
      </Alert>

      {statusMessage && (
        <Alert variant={statusMessage.type === 'error' ? 'destructive' : 'default'}>
          <AlertDescription>{statusMessage.text}</AlertDescription>
        </Alert>
      )}

      {/* Group 1: Deadlines */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {t('groups.deadlines.title')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* declaration_window_days */}
          <div className="space-y-1">
            <Label htmlFor="declaration-window-days">
              {t('groups.deadlines.declarationWindowDays')}
            </Label>
            <p className="text-xs text-muted-foreground">
              {t('groups.deadlines.declarationWindowDaysHint')}
            </p>
            <div className="flex items-center gap-2 max-w-xs pt-1">
              <Input
                id="declaration-window-days"
                type="number"
                min={1}
                max={365}
                required
                value={rules.declaration_window_days}
                onChange={(e) =>
                  updateRule('declaration_window_days', parseInt(e.target.value, 10) || 1)
                }
              />
              <span className="text-sm text-muted-foreground">{t('daysSuffix')}</span>
            </div>
            {renderMetaAndReset('declaration_window_days')}
          </div>

          {/* temporary_storage_days */}
          <div className="space-y-1 border-t pt-4">
            <Label htmlFor="temporary-storage-days">
              {t('groups.deadlines.temporaryStorageDays')}
            </Label>
            <p className="text-xs text-muted-foreground">
              {t('groups.deadlines.temporaryStorageDaysHint')}
            </p>
            <div className="flex items-center gap-2 max-w-xs pt-1">
              <Input
                id="temporary-storage-days"
                type="number"
                min={1}
                max={365}
                required
                value={rules.temporary_storage_days}
                onChange={(e) =>
                  updateRule('temporary_storage_days', parseInt(e.target.value, 10) || 1)
                }
              />
              <span className="text-sm text-muted-foreground">{t('daysSuffix')}</span>
            </div>
            {renderMetaAndReset('temporary_storage_days')}
          </div>

          {/* removal_after_release_days */}
          <div className="space-y-1 border-t pt-4">
            <Label htmlFor="removal-after-release-days">
              {t('groups.deadlines.removalAfterReleaseDays')}
            </Label>
            <p className="text-xs text-muted-foreground">
              {t('groups.deadlines.removalAfterReleaseDaysHint')}
            </p>
            <div className="flex items-center gap-2 max-w-xs pt-1">
              <Input
                id="removal-after-release-days"
                type="number"
                min={1}
                max={365}
                required
                value={rules.removal_after_release_days}
                onChange={(e) =>
                  updateRule('removal_after_release_days', parseInt(e.target.value, 10) || 1)
                }
              />
              <span className="text-sm text-muted-foreground">{t('daysSuffix')}</span>
            </div>
            {renderMetaAndReset('removal_after_release_days')}
          </div>

          {/* deadline_warning_days */}
          <div className="space-y-1 border-t pt-4">
            <Label htmlFor="deadline-warning-days">
              {t('groups.deadlines.deadlineWarningDays')}
            </Label>
            <p className="text-xs text-muted-foreground">
              {t('groups.deadlines.deadlineWarningDaysHint')}
            </p>
            <div className="flex items-center gap-2 max-w-xs pt-1">
              <Input
                id="deadline-warning-days"
                type="number"
                min={0}
                max={30}
                required
                value={rules.deadline_warning_days}
                onChange={(e) =>
                  updateRule('deadline_warning_days', parseInt(e.target.value, 10) || 0)
                }
              />
              <span className="text-sm text-muted-foreground">{t('daysSuffix')}</span>
            </div>
            {renderMetaAndReset('deadline_warning_days')}
          </div>

          {/* authorisation_warning_days */}
          <div className="space-y-1 border-t pt-4">
            <Label htmlFor="authorisation-warning-days">
              {t('groups.deadlines.authorisationWarningDays')}
            </Label>
            <p className="text-xs text-muted-foreground">
              {t('groups.deadlines.authorisationWarningDaysHint')}
            </p>
            <div className="flex items-center gap-2 max-w-xs pt-1">
              <Input
                id="authorisation-warning-days"
                type="number"
                min={0}
                max={90}
                required
                value={rules.authorisation_warning_days}
                onChange={(e) =>
                  updateRule('authorisation_warning_days', parseInt(e.target.value, 10) || 0)
                }
              />
              <span className="text-sm text-muted-foreground">{t('daysSuffix')}</span>
            </div>
            {renderMetaAndReset('authorisation_warning_days')}
          </div>
        </CardContent>
      </Card>

      {/* Group 2: Delivery Order & Signing */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {t('groups.deliveryOrder.title')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* bad_required_before_declaration */}
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-4">
              <div>
                <Label htmlFor="bad-required">
                  {t('groups.deliveryOrder.badRequiredBeforeDeclaration')}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {t('groups.deliveryOrder.badRequiredBeforeDeclarationHint')}
                </p>
              </div>
              <Switch
                id="bad-required"
                checked={rules.bad_required_before_declaration}
                onCheckedChange={handleBadSwitchChange}
              />
            </div>
            {renderMetaAndReset('bad_required_before_declaration')}
          </div>

          {/* bad_required_from */}
          <div className="space-y-1 border-t pt-4">
            <Label htmlFor="bad-required-from">
              {t('groups.deliveryOrder.badRequiredFrom')}
            </Label>
            <p className="text-xs text-muted-foreground">
              {t('groups.deliveryOrder.badRequiredFromHint')}
            </p>
            <div className="max-w-xs pt-1">
              <Input
                id="bad-required-from"
                type="date"
                required
                value={rules.bad_required_from}
                onChange={(e) => updateRule('bad_required_from', e.target.value)}
              />
            </div>
            {renderMetaAndReset('bad_required_from')}
          </div>

          {/* undeclared_may_prepare */}
          <div className="space-y-1 border-t pt-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <Label htmlFor="undeclared-prepare">
                  {t('groups.deliveryOrder.undeclaredMayPrepare')}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {t('groups.deliveryOrder.undeclaredMayPrepareHint')}
                </p>
              </div>
              <Switch
                id="undeclared-prepare"
                checked={rules.undeclared_may_prepare}
                onCheckedChange={(checked) =>
                  updateRule('undeclared_may_prepare', checked)
                }
              />
            </div>
            {renderMetaAndReset('undeclared_may_prepare')}
          </div>

          {/* delegate_notice_days */}
          <div className="space-y-1 border-t pt-4">
            <Label htmlFor="delegate-notice-days">
              {t('groups.deliveryOrder.delegateNoticeDays')}
            </Label>
            <p className="text-xs text-muted-foreground">
              {t('groups.deliveryOrder.delegateNoticeDaysHint')}
            </p>
            <div className="flex items-center gap-2 max-w-xs pt-1">
              <Input
                id="delegate-notice-days"
                type="number"
                min={1}
                max={60}
                required
                value={rules.delegate_notice_days}
                onChange={(e) =>
                  updateRule('delegate_notice_days', parseInt(e.target.value, 10) || 1)
                }
              />
              <span className="text-sm text-muted-foreground">{t('daysSuffix')}</span>
            </div>
            {renderMetaAndReset('delegate_notice_days')}
          </div>
        </CardContent>
      </Card>

      {/* Group 3: Numbering */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {t('groups.numbering.title')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="file-prefix">
              {t('groups.numbering.fileNumberPrefix')}
            </Label>
            <p className="text-xs text-muted-foreground">
              {t('groups.numbering.fileNumberPrefixHint')}
            </p>
            <div className="max-w-xs pt-1">
              <Input
                id="file-prefix"
                required
                maxLength={5}
                value={rules.file_number_prefix}
                onChange={(e) =>
                  updateRule(
                    'file_number_prefix',
                    e.target.value.toUpperCase().replace(/[^A-Z]/g, ''),
                  )
                }
                placeholder={t('prefixPlaceholder')}
              />
            </div>
            {renderMetaAndReset('file_number_prefix')}
          </div>
        </CardContent>
      </Card>

      {/* Submit Button */}
      <div className="flex justify-end pt-4">
        <Button type="submit" disabled={isPending}>
          {isPending ? t('saving') : t('saveAll')}
        </Button>
      </div>

      {/* Confirmation Dialog on disabling BAD */}
      <ConfirmDialog
        open={confirmBadOpen}
        onOpenChange={(open) => !open && handleCancelTurnOffBad()}
        title={t('badConfirm.title')}
        description={t('badConfirm.description')}
        confirmLabel={t('badConfirm.confirm')}
        cancelLabel={t('badConfirm.cancel')}
        destructive
        onConfirm={handleConfirmTurnOffBad}
      />
    </form>
  );
}
