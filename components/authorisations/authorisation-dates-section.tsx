'use client';

import { useTranslations } from 'next-intl';
import { Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { todayDz } from '@/lib/format';
import type { AuthorisationStatus } from './authorisation-sheet-types';

interface AuthorisationDatesSectionProps {
  status: AuthorisationStatus;
  onStatusChange: (status: AuthorisationStatus) => void;
  requestedOn: string;
  onRequestedOnChange: (val: string) => void;
  obtainedOn: string;
  onObtainedOnChange: (val: string) => void;
  expiresOn: string;
  onExpiresOnChange: (val: string) => void;
  singleWindowEnteredOn: string;
  onSingleWindowChange: (val: string) => void;
  canWrite: boolean;
  fieldErrors: Record<string, string[]>;
}

export function AuthorisationDatesSection({
  status,
  onStatusChange,
  requestedOn,
  onRequestedOnChange,
  obtainedOn,
  onObtainedOnChange,
  expiresOn,
  onExpiresOnChange,
  singleWindowEnteredOn,
  onSingleWindowChange,
  canWrite,
  fieldErrors,
}: AuthorisationDatesSectionProps) {
  const t = useTranslations('authorisations');
  const tCommon = useTranslations('common');

  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="auth-status" className="text-xs font-medium">
          {t('sheet.statusLabel')}
        </Label>
        <Select
          value={status}
          onValueChange={(val) => onStatusChange(val as AuthorisationStatus)}
          disabled={!canWrite}
        >
          <SelectTrigger id="auth-status" className="h-9 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="to_request" className="text-xs">
              {t('status.to_request')}
            </SelectItem>
            <SelectItem value="requested" className="text-xs">
              {t('status.requested')}
            </SelectItem>
            <SelectItem value="obtained" className="text-xs">
              {t('status.obtained')}
            </SelectItem>
            <SelectItem value="refused" className="text-xs">
              {t('status.refused')}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {status !== 'to_request' && (
        <div className="p-3 bg-muted/30 border rounded-lg space-y-3">
          <span className="text-[11px] font-semibold text-foreground uppercase tracking-wider block">
            {t('sheet.statusDatesHeading')}
          </span>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="auth-requested-on" className="text-xs font-medium">
                {t('sheet.requestedOnLabel')}
              </Label>
              {!requestedOn && canWrite && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onRequestedOnChange(todayDz())}
                  className="h-5 text-[10px] px-1.5 gap-1 text-primary"
                >
                  <Calendar className="size-2.5" />
                  <span>{tCommon('today')}</span>
                </Button>
              )}
            </div>
            <Input
              id="auth-requested-on"
              type="date"
              value={requestedOn}
              onChange={(e) => onRequestedOnChange(e.target.value)}
              className="h-8 text-xs font-mono"
              disabled={!canWrite}
            />
          </div>

          {status === 'obtained' && (
            <>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="auth-obtained-on" className="text-xs font-medium">
                    {t('sheet.obtainedOnLabel')}{' '}
                    <span className="text-destructive">*</span>
                  </Label>
                  {!obtainedOn && canWrite && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onObtainedOnChange(todayDz())}
                      className="h-5 text-[10px] px-1.5 gap-1 text-primary"
                    >
                      <Calendar className="size-2.5" />
                      <span>{tCommon('today')}</span>
                    </Button>
                  )}
                </div>
                <Input
                  id="auth-obtained-on"
                  type="date"
                  value={obtainedOn}
                  onChange={(e) => onObtainedOnChange(e.target.value)}
                  className="h-8 text-xs font-mono"
                  required
                  disabled={!canWrite}
                />
                {fieldErrors.obtainedOn && (
                  <p className="text-[11px] text-destructive">
                    {t('errors.obtainedBeforeRequested')}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="auth-expires-on" className="text-xs font-medium">
                  {t('sheet.expiresOnLabel')}{' '}
                  <span className="text-muted-foreground font-normal">
                    ({tCommon('optional')})
                  </span>
                </Label>
                <Input
                  id="auth-expires-on"
                  type="date"
                  value={expiresOn}
                  onChange={(e) => onExpiresOnChange(e.target.value)}
                  className="h-8 text-xs font-mono"
                  disabled={!canWrite}
                />
                {fieldErrors.expiresOn && (
                  <p className="text-[11px] text-destructive">
                    {t('errors.expiresBeforeObtained')}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      )}

      <div className="p-3 bg-muted/30 border rounded-lg space-y-1.5">
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="auth-single-window" className="text-xs font-medium block">
              {t('sheet.singleWindowLabel')}
            </Label>
            <span className="text-[10px] text-muted-foreground">
              {t('sheet.singleWindowHelp')}
            </span>
          </div>
          {!singleWindowEnteredOn && canWrite && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onSingleWindowChange(todayDz())}
              className="h-6 text-[10px] px-2 gap-1"
            >
              <Calendar className="size-3" />
              <span>{tCommon('today')}</span>
            </Button>
          )}
        </div>
        <Input
          id="auth-single-window"
          type="date"
          value={singleWindowEnteredOn}
          onChange={(e) => onSingleWindowChange(e.target.value)}
          className="h-8 text-xs font-mono"
          disabled={!canWrite}
        />
      </div>
    </>
  );
}
