'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { UploadCloud, File, AlertCircle, CheckCircle2, RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';
import {
  MAX_FILE_SIZE_BYTES,
  isAllowedFileType,
  sanitizeFileName,
} from '@/lib/validation/documents';
import { registerDocumentVersionAction } from '@/app/(app)/documents/actions';

export interface StagedFile {
  id: string;
  file: File;
  safeName: string;
  status: 'waiting' | 'uploading' | 'saving' | 'done' | 'failed';
  error?: string;
  versionNo?: number;
}

interface FileDropzoneProps {
  firmId: string;
  clientId: string;
  fileId?: string | null;
  documentTypeId?: string;
  documentId?: string | null;
  title?: string | null;
  multiple?: boolean;
  disabled?: boolean;
  compact?: boolean;
  buttonLabel?: string;
  onSuccess?: (result: {
    document_id: string;
    version_id: string;
    version_no: number;
    originalName: string;
  }) => void;
  className?: string;
}

export function FileDropzone({
  firmId,
  clientId,
  fileId,
  documentTypeId,
  documentId,
  title,
  multiple = false,
  disabled = false,
  compact = false,
  buttonLabel,
  onSuccess,
  className,
}: FileDropzoneProps) {
  const t = useTranslations('documents.dropzone');
  const tErrors = useTranslations('documents.errors');
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const [isDragOver, setIsDragOver] = React.useState(false);
  const [stagedFiles, setStagedFiles] = React.useState<StagedFile[]>([]);

  const validateFile = (file: File): string | null => {
    if (!isAllowedFileType(file)) {
      return tErrors('invalidFileType');
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return tErrors('fileTooLarge');
    }
    return null;
  };

  const uploadSingle = async (item: StagedFile) => {
    if (!documentTypeId && !documentId) {
      setStagedFiles((prev) =>
        prev.map((it) =>
          it.id === item.id ? { ...it, status: 'failed', error: tErrors('missingType') } : it
        )
      );
      return;
    }

    setStagedFiles((prev) =>
      prev.map((it) => (it.id === item.id ? { ...it, status: 'uploading', error: undefined } : it))
    );

    try {
      const uploadId = crypto.randomUUID();
      const storagePath = `${firmId}/${uploadId}/${item.safeName}`;
      const supabase = createClient();

      // Step 2: Upload directly to storage bucket with user session
      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(storagePath, item.file, {
          cacheControl: '3600',
          upsert: false,
          contentType: item.file.type || 'application/octet-stream',
        });

      if (uploadError) {
        setStagedFiles((prev) =>
          prev.map((it) =>
            it.id === item.id
              ? { ...it, status: 'failed', error: uploadError.message || tErrors('uploadFailed') }
              : it
          )
        );
        return;
      }

      // Step 3: Register in database via server action
      setStagedFiles((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, status: 'saving' } : it))
      );

      const computedTitle = title || item.file.name.replace(/\.[^/.]+$/, '');

      const res = await registerDocumentVersionAction({
        clientId,
        fileId: fileId || null,
        documentTypeId: documentTypeId || '',
        title: computedTitle,
        storagePath,
        originalName: item.file.name,
        mimeType: item.file.type || 'application/octet-stream',
        sizeBytes: item.file.size,
        documentId: documentId || null,
      });

      if (!res.success || !res.data) {
        setStagedFiles((prev) =>
          prev.map((it) =>
            it.id === item.id
              ? { ...it, status: 'failed', error: res.error || tErrors('savingFailed') }
              : it
          )
        );
        return;
      }

      setStagedFiles((prev) =>
        prev.map((it) =>
          it.id === item.id ? { ...it, status: 'done', versionNo: res.data.version_no } : it
        )
      );

      if (onSuccess) {
        onSuccess({
          document_id: res.data.document_id,
          version_id: res.data.version_id,
          version_no: res.data.version_no,
          originalName: item.file.name,
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tErrors('uploadFailed');
      setStagedFiles((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, status: 'failed', error: msg } : it))
      );
    }
  };

  const processFiles = (files: FileList | File[]) => {
    if (disabled) return;
    const list = Array.from(files);
    const newItems: StagedFile[] = [];

    const toProcess = multiple ? list : list.slice(0, 1);

    for (const f of toProcess) {
      const error = validateFile(f);
      const item: StagedFile = {
        id: crypto.randomUUID(),
        file: f,
        safeName: sanitizeFileName(f.name),
        status: error ? 'failed' : 'uploading',
        error: error || undefined,
      };
      newItems.push(item);
    }

    setStagedFiles((prev) => (multiple ? [...prev, ...newItems] : newItems));

    for (const item of newItems) {
      if (!item.error) {
        uploadSingle(item);
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    if (disabled) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const removeStaged = (id: string) => {
    setStagedFiles((prev) => prev.filter((it) => it.id !== id));
  };

  return (
    <div className={cn('space-y-3', className)}>
      {/* Drop Target */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => {
          if (!disabled && fileInputRef.current) {
            fileInputRef.current.value = '';
            fileInputRef.current.click();
          }
        }}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={cn(
          'border-2 border-dashed rounded-lg transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
          compact ? 'p-3 flex items-center justify-between gap-3 text-xs' : 'p-6 text-center space-y-2',
          isDragOver
            ? 'border-primary bg-primary/5'
            : 'border-border hover:border-primary/50 hover:bg-muted/30',
          disabled && 'opacity-60 cursor-not-allowed pointer-events-none'
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.docx,.xlsx,application/pdf,image/jpeg,image/png,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          multiple={multiple}
          disabled={disabled}
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              processFiles(e.target.files);
            }
          }}
        />

        {compact ? (
          <>
            <div className="flex items-center gap-2 text-muted-foreground">
              <UploadCloud className="size-4 shrink-0 text-primary" />
              <span className="truncate">
                {buttonLabel || t('dropSingleOrBrowse')}
              </span>
            </div>
            <span className="text-[10px] text-muted-foreground shrink-0">
              PDF, JPG, PNG, DOCX, XLSX (20 Mo)
            </span>
          </>
        ) : (
          <>
            <div className="mx-auto size-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <UploadCloud className="size-5" />
            </div>
            <div className="text-xs">
              <span className="font-semibold text-primary hover:underline">
                {buttonLabel || t('clickToUpload')}
              </span>{' '}
              <span className="text-muted-foreground">{t('orDragAndDrop')}</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {t('allowedFormatsHint')}
            </p>
          </>
        )}
      </div>

      {/* Staged and Active Uploads List */}
      {stagedFiles.length > 0 && (
        <div className="space-y-2 text-xs">
          {stagedFiles.map((item) => (
            <div
              key={item.id}
              className="p-2.5 rounded-md border bg-card flex flex-col gap-1.5 shadow-2xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <File className="size-4 text-muted-foreground shrink-0" />
                  <span className="truncate font-medium text-foreground">
                    {item.file.name}
                  </span>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    ({(item.file.size / 1024 / 1024).toFixed(1)} Mo)
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {item.status === 'done' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-success">
                      <CheckCircle2 className="size-3.5" />
                      {t('uploaded', { version: item.versionNo || 1 })}
                    </span>
                  )}

                  {item.status === 'failed' && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => uploadSingle(item)}
                      className="h-6 px-2 text-[11px] text-destructive hover:bg-destructive/10 gap-1"
                    >
                      <RefreshCw className="size-3" />
                      <span>{t('retry')}</span>
                    </Button>
                  )}

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeStaged(item.id)}
                    className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3.5" />
                    <span className="sr-only">{t('remove')}</span>
                  </Button>
                </div>
              </div>

              {/* Indeterminate progress bar during upload and metadata save */}
              {(item.status === 'uploading' || item.status === 'saving') && (
                <div className="space-y-1">
                  <div className="h-1.5 w-full bg-muted overflow-hidden rounded-full">
                    <div className="h-full bg-primary animate-pulse w-full rounded-full" />
                  </div>
                  <div className="text-[10px] text-muted-foreground italic">
                    {item.status === 'uploading' ? t('uploading') : t('saving')}
                  </div>
                </div>
              )}

              {/* Error message next to file */}
              {item.status === 'failed' && item.error && (
                <div className="flex items-center gap-1 text-[11px] text-destructive">
                  <AlertCircle className="size-3.5 shrink-0" />
                  <span>{item.error}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
