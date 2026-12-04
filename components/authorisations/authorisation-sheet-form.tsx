'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, usePathname } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import {
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  createAuthorisationAction,
  updateAuthorisationAction,
} from '@/app/(app)/authorisations/actions';
import { toast } from 'sonner';
import { todayDz } from '@/lib/format';
import { resolveLocale } from '@/lib/i18n/locale';
import { AuthorisationCoreFields } from './authorisation-core-fields';
import { AuthorisationKindCombobox } from './authorisation-kind-combobox';
import { AuthorisationDatesSection } from './authorisation-dates-section';
import { AuthorisationScanSection } from './authorisation-scan-section';
import type {
  AttachedDocInfo,
  AuthorisationSheetProps,
  AuthorisationStatus,
} from './authorisation-sheet-types';

interface AuthorisationSheetFormProps
  extends Omit<AuthorisationSheetProps, 'open' | 'onOpenChange'> {
  onClose: () => void;
}

export function AuthorisationSheetForm({
  firmId,
  authorisation,
  defaultClientId,
  defaultFileId,
  defaultStatus,
  clients,
  files,
  documentTypeId,
  canWrite,
  onClose,
  onSuccess,
}: AuthorisationSheetFormProps) {
  const t = useTranslations('authorisations');
  const tCommon = useTranslations('common');
  const locale = resolveLocale(useLocale());
  const router = useRouter();
  const pathname = usePathname();
  const isEditing = Boolean(authorisation?.id);

  const [clientId, setClientId] = React.useState(
    authorisation?.client_id || defaultClientId || clients[0]?.id || '',
  );
  const [fileId, setFileId] = React.useState(authorisation?.file_id || defaultFileId || '');
  const [kind, setKind] = React.useState(authorisation?.kind || '');
  const [issuingBody, setIssuingBody] = React.useState(authorisation?.issuing_body || '');
  const [reference, setReference] = React.useState(authorisation?.reference || '');
  const [status, setStatus] = React.useState<AuthorisationStatus>(
    authorisation?.status || defaultStatus || 'to_request',
  );
  const [requestedOn, setRequestedOn] = React.useState(
    authorisation?.requested_on || (defaultStatus === 'requested' ? todayDz() : ''),
  );
  const [obtainedOn, setObtainedOn] = React.useState(
    authorisation?.obtained_on || (defaultStatus === 'obtained' ? todayDz() : ''),
  );
  const [expiresOn, setExpiresOn] = React.useState(authorisation?.expires_on || '');
  const [singleWindowEnteredOn, setSingleWindowEnteredOn] = React.useState(
    authorisation?.single_window_entered_on || '',
  );
  const [notes, setNotes] = React.useState(authorisation?.notes || '');
  const [documentId, setDocumentId] = React.useState<string | null>(
    authorisation?.document_id || null,
  );
  const [attachedDocInfo, setAttachedDocInfo] = React.useState<AttachedDocInfo | null>(() =>
    authorisation?.document
      ? {
          versionId: authorisation.document.current_version_id,
          originalName: authorisation.document.original_name,
        }
      : null,
  );
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});

  const clientFiles = React.useMemo(
    () => files.filter((f) => f.client_id === clientId && f.status === 'open'),
    [files, clientId],
  );

  const handleClientChange = (newClientId: string) => {
    setClientId(newClientId);
    if (!files.some((f) => f.id === fileId && f.client_id === newClientId)) setFileId('');
  };

  const handleStatusChange = (newStatus: AuthorisationStatus) => {
    setStatus(newStatus);
    if (newStatus === 'requested' && !requestedOn) setRequestedOn(todayDz());
    else if (newStatus === 'obtained' && !obtainedOn) setObtainedOn(todayDz());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) return;
    setSaving(true);
    setError(null);
    setFieldErrors({});
    const payload = {
      clientId, fileId: fileId || null, kind: kind.trim(),
      issuingBody: issuingBody.trim() || null, reference: reference.trim() || null,
      status, requestedOn: requestedOn || null, obtainedOn: obtainedOn || null,
      expiresOn: expiresOn || null, singleWindowEnteredOn: singleWindowEnteredOn || null,
      documentId: documentId || null, notes: notes.trim() || null,
    };
    const res =
      isEditing && authorisation?.id
        ? await updateAuthorisationAction(authorisation.id, payload, pathname)
        : await createAuthorisationAction(payload);
    setSaving(false);
    if (!res.ok) {
      setError(res.error || tCommon('error'));
      return;
    }
    toast.success(t('toasts.saved'));
    onClose();
    onSuccess?.();
    router.refresh();
  };

  return (
    <>
      <SheetHeader className="pb-4 border-b">
        <SheetTitle className="text-base font-bold text-foreground">
          {isEditing ? t('sheet.editTitle') : t('sheet.newTitle')}
        </SheetTitle>
        <SheetDescription className="text-xs text-muted-foreground">
          {isEditing ? t('sheet.editDesc') : t('sheet.newDesc')}
        </SheetDescription>
      </SheetHeader>

      <form onSubmit={handleSubmit} className="space-y-4 pt-4 text-xs">
        {error && (
          <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive rounded-md flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <AuthorisationCoreFields
          clientId={clientId}
          onClientChange={handleClientChange}
          fileId={fileId}
          onFileChange={setFileId}
          reference={reference}
          onReferenceChange={setReference}
          issuingBody={issuingBody}
          onIssuingBodyChange={setIssuingBody}
          clients={clients}
          clientFiles={clientFiles}
          canWrite={canWrite}
          clientError={fieldErrors.clientId?.[0]}
        />

        <AuthorisationKindCombobox
          kind={kind}
          onChangeKind={setKind}
          locale={locale}
          canWrite={canWrite}
          errorMessage={fieldErrors.kind?.[0]}
        />

        <AuthorisationDatesSection
          status={status}
          onStatusChange={handleStatusChange}
          requestedOn={requestedOn}
          onRequestedOnChange={setRequestedOn}
          obtainedOn={obtainedOn}
          onObtainedOnChange={setObtainedOn}
          expiresOn={expiresOn}
          onExpiresOnChange={setExpiresOn}
          singleWindowEnteredOn={singleWindowEnteredOn}
          onSingleWindowChange={setSingleWindowEnteredOn}
          canWrite={canWrite}
          fieldErrors={fieldErrors}
        />

        <div className="space-y-1.5">
          <Label htmlFor="auth-notes" className="text-xs font-medium">
            {t('sheet.notesLabel')}
          </Label>
          <Textarea
            id="auth-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={
              status === 'refused' ? t('sheet.refusedNotesPlaceholder') : t('sheet.notesPlaceholder')
            }
            rows={3}
            className="text-xs"
            disabled={!canWrite}
          />
        </div>

        <AuthorisationScanSection
          firmId={firmId}
          clientId={clientId}
          fileId={fileId}
          documentTypeId={documentTypeId}
          kind={kind}
          locale={locale}
          canWrite={canWrite}
          attachedDocInfo={attachedDocInfo}
          onAttach={(docId, info) => {
            setDocumentId(docId);
            setAttachedDocInfo(info);
          }}
          onRemove={() => {
            setDocumentId(null);
            setAttachedDocInfo(null);
          }}
        />

        <SheetFooter className="pt-4 border-t flex flex-row items-center justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={saving}>
            {tCommon('cancel')}
          </Button>
          {canWrite && (
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? tCommon('saving') : tCommon('save')}
            </Button>
          )}
        </SheetFooter>
      </form>
    </>
  );
}
