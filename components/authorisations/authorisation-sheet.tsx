'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Check,
  ChevronsUpDown,
  FileText,
  Calendar,
  ExternalLink,
  Trash2,
  AlertCircle,
  Plus,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  AUTHORISATION_KINDS,
  getAuthorisationKindLabel,
} from '@/lib/domain/authorisation-kinds';
import {
  createAuthorisationAction,
  updateAuthorisationAction,
} from '@/app/(app)/authorisations/actions';
import { FileDropzone } from '@/components/documents/file-dropzone';
import { toast } from 'sonner';
import { todayDz } from '@/lib/format';

export interface AuthorisationClientOption {
  id: string;
  name: string;
}

export interface AuthorisationFileOption {
  id: string;
  number: string;
  client_id: string;
  status: string;
}

export interface AuthorisationDetail {
  id: string;
  client_id: string;
  file_id: string | null;
  kind: string;
  issuing_body: string | null;
  reference: string | null;
  status: 'to_request' | 'requested' | 'obtained' | 'refused';
  requested_on: string | null;
  obtained_on: string | null;
  expires_on: string | null;
  single_window_entered_on: string | null;
  document_id: string | null;
  notes: string | null;
  document?: {
    id: string;
    current_version_id: string | null;
    original_name: string | null;
  } | null;
}

interface AuthorisationSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  firmId: string;
  authorisation?: AuthorisationDetail | null;
  defaultClientId?: string;
  defaultFileId?: string;
  defaultStatus?: 'to_request' | 'requested' | 'obtained' | 'refused';
  clients: AuthorisationClientOption[];
  files: AuthorisationFileOption[];
  documentTypeId?: string;
  canWrite: boolean;
  onSuccess?: () => void;
}

export function AuthorisationSheet(props: AuthorisationSheetProps) {
  const { open, onOpenChange, authorisation, ...rest } = props;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handleClose = () => {
    onOpenChange(false);
    const params = new URLSearchParams(searchParams.toString());
    if (params.has('authorisation')) {
      params.delete('authorisation');
      const newQuery = params.toString();
      router.replace(newQuery ? `${pathname}?${newQuery}` : pathname);
    }
  };

  return (
    <Sheet open={open} onOpenChange={(val) => !val && handleClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[480px] overflow-y-auto p-6"
      >
        {open && (
          <AuthorisationSheetForm
            key={
              authorisation?.id ??
              (props.defaultStatus ? `new-${props.defaultStatus}` : 'new')
            }
            authorisation={authorisation}
            onClose={handleClose}
            {...rest}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

interface AuthorisationSheetFormProps {
  firmId: string;
  authorisation?: AuthorisationDetail | null;
  defaultClientId?: string;
  defaultFileId?: string;
  defaultStatus?: 'to_request' | 'requested' | 'obtained' | 'refused';
  clients: AuthorisationClientOption[];
  files: AuthorisationFileOption[];
  documentTypeId?: string;
  canWrite: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

function AuthorisationSheetForm({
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
  const locale = useLocale() as 'fr' | 'ar';
  const router = useRouter();
  const pathname = usePathname();

  const isEditing = Boolean(authorisation?.id);

  // Form State initialized directly from props
  const [clientId, setClientId] = React.useState(
    authorisation?.client_id || defaultClientId || clients[0]?.id || ''
  );
  const [fileId, setFileId] = React.useState(
    authorisation?.file_id || defaultFileId || ''
  );
  const [kind, setKind] = React.useState(authorisation?.kind || '');
  const [issuingBody, setIssuingBody] = React.useState(
    authorisation?.issuing_body || ''
  );
  const [reference, setReference] = React.useState(
    authorisation?.reference || ''
  );
  const [status, setStatus] = React.useState<
    'to_request' | 'requested' | 'obtained' | 'refused'
  >(authorisation?.status || defaultStatus || 'to_request');
  const [requestedOn, setRequestedOn] = React.useState(
    authorisation?.requested_on || (defaultStatus === 'requested' ? todayDz() : '')
  );
  const [obtainedOn, setObtainedOn] = React.useState(
    authorisation?.obtained_on || (defaultStatus === 'obtained' ? todayDz() : '')
  );
  const [expiresOn, setExpiresOn] = React.useState(
    authorisation?.expires_on || ''
  );
  const [singleWindowEnteredOn, setSingleWindowEnteredOn] = React.useState(
    authorisation?.single_window_entered_on || ''
  );
  const [notes, setNotes] = React.useState(authorisation?.notes || '');
  const [documentId, setDocumentId] = React.useState<string | null>(
    authorisation?.document_id || null
  );
  const [attachedDocInfo, setAttachedDocInfo] = React.useState<{
    versionId: string | null;
    originalName: string | null;
  } | null>(
    authorisation?.document
      ? {
          versionId: authorisation.document.current_version_id,
          originalName: authorisation.document.original_name,
        }
      : null
  );

  // Kind combobox state
  const [kindOpen, setKindOpen] = React.useState(false);
  const [kindSearch, setKindSearch] = React.useState('');

  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});
  const [showDropzone, setShowDropzone] = React.useState(false);

  // Handle client selection change: reset fileId if selected file does not belong to client
  const handleClientChange = (newClientId: string) => {
    setClientId(newClientId);
    const fileMatches = files.some(
      (f) => f.id === fileId && f.client_id === newClientId
    );
    if (!fileMatches) {
      setFileId('');
    }
  };

  // Filter open files for selected client
  const clientFiles = React.useMemo(() => {
    return files.filter((f) => f.client_id === clientId && f.status === 'open');
  }, [files, clientId]);

  // Handle status change auto-defaults
  const handleStatusChange = (
    newStatus: 'to_request' | 'requested' | 'obtained' | 'refused'
  ) => {
    setStatus(newStatus);
    if (newStatus === 'requested' && !requestedOn) {
      setRequestedOn(todayDz());
    } else if (newStatus === 'obtained' && !obtainedOn) {
      setObtainedOn(todayDz());
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) return;

    setSaving(true);
    setError(null);
    setFieldErrors({});

    const payload = {
      clientId,
      fileId: fileId || null,
      kind: kind.trim(),
      issuingBody: issuingBody.trim() || null,
      reference: reference.trim() || null,
      status,
      requestedOn: requestedOn || null,
      obtainedOn: obtainedOn || null,
      expiresOn: expiresOn || null,
      singleWindowEnteredOn: singleWindowEnteredOn || null,
      documentId: documentId || null,
      notes: notes.trim() || null,
    };

    let res;
    if (isEditing && authorisation?.id) {
      res = await updateAuthorisationAction(authorisation.id, payload, pathname);
    } else {
      res = await createAuthorisationAction(payload);
    }

    setSaving(false);

    if (!res.success) {
      setError(res.error || tCommon('error'));
      if ('fieldErrors' in res && res.fieldErrors) {
        setFieldErrors(res.fieldErrors as Record<string, string[]>);
      }
      return;
    }

    toast.success(t('toasts.saved'));
    onClose();
    if (onSuccess) {
      onSuccess();
    }
    router.refresh();
  };

  // Filter kinds for combobox
  const filteredKinds = AUTHORISATION_KINDS.filter((k) => {
    const label = locale === 'ar' ? k.labelAr : k.labelFr;
    return (
      label.toLowerCase().includes(kindSearch.toLowerCase()) ||
      k.key.toLowerCase().includes(kindSearch.toLowerCase())
    );
  });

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

          {/* Client (Required) */}
          <div className="space-y-1.5">
            <Label htmlFor="auth-client" className="text-xs font-medium">
              {t('sheet.clientLabel')} <span className="text-destructive">*</span>
            </Label>
            <Select
              value={clientId}
              onValueChange={handleClientChange}
              disabled={!canWrite}
            >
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
            {fieldErrors.clientId && (
              <p className="text-[11px] text-destructive">{fieldErrors.clientId[0]}</p>
            )}
          </div>

          {/* File (Optional) */}
          <div className="space-y-1.5">
            <Label htmlFor="auth-file" className="text-xs font-medium">
              {t('sheet.fileLabel')}{' '}
              <span className="text-muted-foreground font-normal">
                ({tCommon('optional')})
              </span>
            </Label>
            <Select
              value={fileId || 'none'}
              onValueChange={(val) => setFileId(val === 'none' ? '' : val)}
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

          {/* Kind (Required Combobox / Write-in) */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">
              {t('sheet.kindLabel')} <span className="text-destructive">*</span>
            </Label>
            <Popover open={kindOpen} onOpenChange={setKindOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={kindOpen}
                  className="w-full justify-between h-9 text-xs font-normal"
                  disabled={!canWrite}
                >
                  <span className="truncate">
                    {kind ? getAuthorisationKindLabel(kind, locale) : t('sheet.selectKind')}
                  </span>
                  <ChevronsUpDown className="ms-2 size-3.5 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[420px] p-2" align="start">
                <div className="space-y-2">
                  <Input
                    placeholder={t('sheet.searchOrTypeKind')}
                    value={kindSearch}
                    onChange={(e) => setKindSearch(e.target.value)}
                    className="h-8 text-xs"
                  />
                  <div className="max-h-48 overflow-y-auto space-y-1 pe-1">
                    {filteredKinds.map((k) => (
                      <div
                        key={k.key}
                        onClick={() => {
                          setKind(k.key);
                          setKindOpen(false);
                          setKindSearch('');
                        }}
                        className={cn(
                          'flex items-center justify-between px-2.5 py-1.5 rounded-sm text-xs cursor-pointer hover:bg-muted',
                          kind === k.key && 'bg-primary/10 text-primary font-medium'
                        )}
                      >
                        <span>{locale === 'ar' ? k.labelAr : k.labelFr}</span>
                        {kind === k.key && <Check className="size-3.5 text-primary" />}
                      </div>
                    ))}
                    {kindSearch.trim() &&
                      !filteredKinds.some(
                        (k) =>
                          (locale === 'ar' ? k.labelAr : k.labelFr).toLowerCase() ===
                          kindSearch.trim().toLowerCase()
                      ) && (
                        <div
                          onClick={() => {
                            setKind(kindSearch.trim());
                            setKindOpen(false);
                            setKindSearch('');
                          }}
                          className="flex items-center gap-1.5 px-2.5 py-2 rounded-sm text-xs cursor-pointer hover:bg-muted text-primary border-t"
                        >
                          <Plus className="size-3" />
                          <span>
                            {t('sheet.useCustomKind', { name: kindSearch.trim() })}
                          </span>
                        </div>
                      )}
                  </div>
                </div>
              </PopoverContent>
            </Popover>
            {fieldErrors.kind && (
              <p className="text-[11px] text-destructive">{fieldErrors.kind[0]}</p>
            )}
          </div>

          {/* Reference & Issuing Body */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="auth-ref" className="text-xs font-medium">
                {t('sheet.referenceLabel')}
              </Label>
              <Input
                id="auth-ref"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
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
                onChange={(e) => setIssuingBody(e.target.value)}
                placeholder={t('sheet.authorityPlaceholder')}
                className="h-9 text-xs"
                disabled={!canWrite}
              />
            </div>
          </div>

          {/* Status */}
          <div className="space-y-1.5">
            <Label htmlFor="auth-status" className="text-xs font-medium">
              {t('sheet.statusLabel')}
            </Label>
            <Select
              value={status}
              onValueChange={(val) =>
                handleStatusChange(
                  val as 'to_request' | 'requested' | 'obtained' | 'refused'
                )
              }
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

          {/* Conditional Dates by Status */}
          {status !== 'to_request' && (
            <div className="p-3 bg-muted/30 border rounded-lg space-y-3">
              <span className="text-[11px] font-semibold text-foreground uppercase tracking-wider block">
                {t('sheet.statusDatesHeading')}
              </span>

              {/* Requested On (for requested, obtained, refused) */}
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
                      onClick={() => setRequestedOn(todayDz())}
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
                  onChange={(e) => setRequestedOn(e.target.value)}
                  className="h-8 text-xs font-mono"
                  disabled={!canWrite}
                />
              </div>

              {/* Obtained On & Expires On (shown when status === 'obtained') */}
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
                          onClick={() => setObtainedOn(todayDz())}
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
                      onChange={(e) => setObtainedOn(e.target.value)}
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
                      onChange={(e) => setExpiresOn(e.target.value)}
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

          {/* Single Window Date (available in all statuses) */}
          <div className="p-3 bg-muted/30 border rounded-lg space-y-1.5">
            <div className="flex items-center justify-between">
              <div>
                <Label
                  htmlFor="auth-single-window"
                  className="text-xs font-medium block"
                >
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
                  onClick={() => setSingleWindowEnteredOn(todayDz())}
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
              onChange={(e) => setSingleWindowEnteredOn(e.target.value)}
              className="h-8 text-xs font-mono"
              disabled={!canWrite}
            />
          </div>

          {/* Notes (textarea) */}
          <div className="space-y-1.5">
            <Label htmlFor="auth-notes" className="text-xs font-medium">
              {t('sheet.notesLabel')}
            </Label>
            <Textarea
              id="auth-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                status === 'refused'
                  ? t('sheet.refusedNotesPlaceholder')
                  : t('sheet.notesPlaceholder')
              }
              rows={3}
              className="text-xs"
              disabled={!canWrite}
            />
          </div>

          {/* Scan Document Attachment */}
          <div className="p-3 border rounded-lg space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium flex items-center gap-1.5">
                <FileText className="size-3.5 text-muted-foreground" />
                <span>{t('sheet.scanAttachmentLabel')}</span>
              </Label>
              {attachedDocInfo && canWrite && !showDropzone && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDropzone(true)}
                  className="h-6 text-[10px] px-2 text-primary"
                >
                  {t('sheet.replaceScan')}
                </Button>
              )}
            </div>

            {attachedDocInfo && !showDropzone ? (
              <div className="p-2.5 bg-card border rounded-md flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="size-4 text-primary shrink-0" />
                  <span className="truncate font-medium text-foreground">
                    {attachedDocInfo.originalName || t('sheet.attachedScanName')}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {attachedDocInfo.versionId && (
                    <a
                      href={`/documents/${attachedDocInfo.versionId}/download`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline font-medium px-2 py-1"
                    >
                      <span>{tCommon('open')}</span>
                      <ExternalLink className="size-3" />
                    </a>
                  )}
                  {canWrite && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setDocumentId(null);
                        setAttachedDocInfo(null);
                      }}
                      className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            ) : canWrite ? (
              <div className="space-y-2">
                <FileDropzone
                  compact
                  firmId={firmId}
                  clientId={clientId}
                  fileId={fileId || null}
                  documentTypeId={documentTypeId}
                  title={kind ? `${getAuthorisationKindLabel(kind, locale)}` : 'Scan'}
                  buttonLabel={t('sheet.uploadScanButton')}
                  onSuccess={(res) => {
                    setDocumentId(res.document_id);
                    setAttachedDocInfo({
                      versionId: res.version_id,
                      originalName: res.originalName,
                    });
                    setShowDropzone(false);
                  }}
                />
                {showDropzone && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowDropzone(false)}
                    className="h-6 text-[10px] text-muted-foreground"
                  >
                    {tCommon('cancel')}
                  </Button>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-muted-foreground italic">
                {t('sheet.noScanAttached')}
              </p>
            )}
          </div>

          <SheetFooter className="pt-4 border-t flex flex-row items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={saving}
            >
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
