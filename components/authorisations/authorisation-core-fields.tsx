'use client';

import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type {
  AuthorisationClientOption,
  AuthorisationFileOption,
} from './authorisation-sheet-types';

interface AuthorisationCoreFieldsProps {
  clientId: string;
  onClientChange: (val: string) => void;
  fileId: string;
  onFileChange: (val: string) => void;
  reference: string;
  onReferenceChange: (val: string) => void;
  issuingBody: string;
  onIssuingBodyChange: (val: string) => void;
  clients: AuthorisationClientOption[];
  clientFiles: AuthorisationFileOption[];
  canWrite: boolean;
  clientError?: string;
}

export function AuthorisationCoreFields({
  clientId,
  onClientChange,
  fileId,
  onFileChange,
  reference,
  onReferenceChange,
  issuingBody,
  onIssuingBodyChange,
  clients,
  clientFiles,
  canWrite,
  clientError,
}: AuthorisationCoreFieldsProps) {
  const t = useTranslations('authorisations');
  const tCommon = useTranslations('common');

  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="auth-client" className="text-xs font-medium">
          {t('sheet.clientLabel')} <span className="text-destructive">*</span>
        </Label>
        <Select value={clientId} onValueChange={onClientChange} disabled={!canWrite}>
          <SelectTrigger id="auth-client" className="h-9 text-xs">
            <SelectValue placeholder={t('sheet.selectClient')} />
          </SelectTrigger>
          <SelectContent>
            {clients.map((c) => (
              <SelectItem key={c.id} value={c.id} className="text-xs">
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {clientError && <p className="text-[11px] text-destructive">{clientError}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="auth-file" className="text-xs font-medium">
          {t('sheet.fileLabel')}{' '}
          <span className="text-muted-foreground font-normal">({tCommon('optional')})</span>
        </Label>
        <Select
          value={fileId || 'none'}
          onValueChange={(val) => onFileChange(val === 'none' ? '' : val)}
          disabled={!canWrite}
        >
          <SelectTrigger id="auth-file" className="h-9 text-xs">
            <SelectValue placeholder={t('sheet.selectFile')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none" className="text-xs">
              {t('sheet.noFileLinked')}
            </SelectItem>
            {clientFiles.map((f) => (
              <SelectItem key={f.id} value={f.id} className="text-xs font-mono">
                {f.number}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {clientFiles.length === 0 && clientId && (
          <p className="text-[10px] text-muted-foreground italic">
            {t('sheet.noOpenFilesForClient')}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="auth-ref" className="text-xs font-medium">
            {t('sheet.referenceLabel')}
          </Label>
          <Input
            id="auth-ref"
            value={reference}
            onChange={(e) => onReferenceChange(e.target.value)}
            placeholder={t('sheet.referencePlaceholder')}
            className="h-9 text-xs font-mono"
            disabled={!canWrite}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="auth-body" className="text-xs font-medium">
            {t('sheet.issuingBodyLabel')}
          </Label>
          <Input
            id="auth-body"
            value={issuingBody}
            onChange={(e) => onIssuingBodyChange(e.target.value)}
            placeholder={t('sheet.authorityPlaceholder')}
            className="h-9 text-xs"
            disabled={!canWrite}
          />
        </div>
      </div>
    </>
  );
}
