'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FileDropzone } from './file-dropzone';

export interface DocTypeOption {
  id: string;
  name: string;
  scope: 'file' | 'client';
}

interface AddDocumentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  firmId: string;
  clientId: string;
  fileId?: string | null;
  documentTypes: DocTypeOption[];
  onSuccess?: () => void;
}

export function AddDocumentDialog({
  open,
  onOpenChange,
  firmId,
  clientId,
  fileId,
  documentTypes,
  onSuccess,
}: AddDocumentDialogProps) {
  const t = useTranslations('documents.add');
  const [selectedTypeId, setSelectedTypeId] = React.useState<string>('');
  const [title, setTitle] = React.useState<string>('');

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setSelectedTypeId(documentTypes[0]?.id || '');
      setTitle('');
    }
    onOpenChange(newOpen);
  };

  // Filter types according to scope: if fileId is null, only client-level types
  const availableTypes = fileId
    ? documentTypes
    : documentTypes.filter((dt) => dt.scope === 'client');

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription>{t('description')}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Document Type Picker */}
          <div className="space-y-1.5">
            <Label htmlFor="doc-type-select" className="text-xs font-medium">
              {t('typeLabel')} <span className="text-destructive">*</span>
            </Label>
            <Select
              value={selectedTypeId}
              onValueChange={setSelectedTypeId}
            >
              <SelectTrigger id="doc-type-select" className="text-xs">
                <SelectValue placeholder={t('selectTypePlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                {availableTypes.map((dt) => (
                  <SelectItem key={dt.id} value={dt.id} className="text-xs">
                    {dt.name} {dt.scope === 'client' ? `(${t('clientScope')})` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Optional Title */}
          <div className="space-y-1.5">
            <Label htmlFor="doc-title-input" className="text-xs font-medium">
              {t('titleLabel')} <span className="text-muted-foreground font-normal">({t('optional')})</span>
            </Label>
            <Input
              id="doc-title-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('titlePlaceholder')}
              className="text-xs"
            />
          </div>

          {/* Dropzone with multiple allowed */}
          <div className="space-y-1.5 pt-2">
            <Label className="text-xs font-medium">{t('filesLabel')}</Label>
            <FileDropzone
              firmId={firmId}
              clientId={clientId}
              fileId={fileId}
              documentTypeId={selectedTypeId}
              title={title || undefined}
              multiple={true}
              disabled={!selectedTypeId}
              onSuccess={() => {
                if (onSuccess) onSuccess();
              }}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
