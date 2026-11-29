'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { History, Download, ExternalLink } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/format';

export interface VersionInfo {
  id: string;
  version_no: number;
  original_name: string;
  size_bytes: number;
  status: 'pending' | 'verified' | 'rejected';
  uploaded_at: string;
  uploader_name?: string | null;
  rejected_reason?: string | null;
}

interface VersionsPopoverProps {
  versions: VersionInfo[];
  trigger?: React.ReactNode;
}

export function VersionsPopover({ versions, trigger }: VersionsPopoverProps) {
  const t = useTranslations('documents.versions');
  const tStatus = useTranslations('documents.status');
  const locale = useLocale() as 'fr' | 'ar';

  const sorted = [...versions].sort((a, b) => b.version_no - a.version_no);

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'verified':
        return 'success';
      case 'rejected':
        return 'destructive';
      case 'pending':
      default:
        return 'secondary';
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        {trigger || (
          <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs">
            <History className="size-3.5" />
            <span>{t('button')}</span>
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-80 p-3 text-xs" align="end">
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b pb-2">
            <h4 className="font-semibold text-foreground flex items-center gap-1.5">
              <History className="size-3.5 text-muted-foreground" />
              <span>{t('title')}</span>
            </h4>
            <span className="text-[11px] text-muted-foreground">
              {t('totalVersions', { count: versions.length })}
            </span>
          </div>

          {sorted.length === 0 ? (
            <p className="text-muted-foreground text-center py-2">{t('noVersions')}</p>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pe-1">
              {sorted.map((v) => (
                <div
                  key={v.id}
                  className="p-2 rounded-md border bg-muted/20 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      v{v.version_no}
                    </span>
                    <Badge variant={getStatusBadgeVariant(v.status) as 'default' | 'secondary' | 'destructive' | 'outline'} className="text-[10px] px-1.5 py-0">
                      {tStatus(v.status)}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>{v.uploader_name || t('unknownUploader')}</span>
                    <span>{formatDateTime(v.uploaded_at, locale)}</span>
                  </div>

                  {v.status === 'rejected' && v.rejected_reason && (
                    <p className="text-[10px] text-destructive italic bg-destructive/10 p-1 rounded">
                      {v.rejected_reason}
                    </p>
                  )}

                  <div className="pt-1 flex items-center justify-between border-t border-border/50 text-[11px]">
                    <span className="truncate max-w-[160px] text-muted-foreground">
                      {v.original_name}
                    </span>
                    <a
                      href={`/documents/${v.id}/download`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline font-medium"
                    >
                      <Download className="size-3" />
                      <span>{t('download')}</span>
                      <ExternalLink className="size-2.5 opacity-70" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
