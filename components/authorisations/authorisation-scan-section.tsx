'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { ExternalLink, FileText, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { FileDropzone } from '@/components/documents/file-dropzone';
import { getAuthorisationKindLabel } from '@/lib/domain/authorisation-kinds';
import type { Locale } from '@/lib/i18n/locale';
import type { AttachedDocInfo } from './authorisation-sheet-types';

interface AuthorisationScanSectionProps {
  firmId: string;
  clientId: string;
  fileId: string;
  documentTypeId?: string;
  kind: string;
  locale: Locale;
  canWrite: boolean;
  attachedDocInfo: AttachedDocInfo | null;
  onAttach: (docId: string, info: AttachedDocInfo) => void;
  onRemove: () => void;
}

export function AuthorisationScanSection({
  firmId,
  clientId,
  fileId,
  documentTypeId,
  kind,
  locale,
  canWrite,
  attachedDocInfo,
  onAttach,
  onRemove,
}: AuthorisationScanSectionProps) {
  const t = useTranslations('authorisations');
  const tCommon = useTranslations('common');
  const [showDropzone, setShowDropzone] = React.useState(false);

  return (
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
                onClick={onRemove}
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
            title={kind ? getAuthorisationKindLabel(kind, locale) : t('sheet.attachedScanName')}
            buttonLabel={t('sheet.uploadScanButton')}
            onSuccess={(res) => {
              onAttach(res.document_id, {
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
  );
}
