'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { cn } from '@/lib/utils';
import { formatDateDz } from '@/lib/format';
import type { ShippingFileDetail } from './file-detail-types';

interface DeclarationChannelCardProps {
  file: ShippingFileDetail;
  isOpen: boolean;
  canChangeStage: boolean;
  onOpenChannelDialog: () => void;
}

export function DeclarationChannelCard({
  file,
  isOpen,
  canChangeStage,
  onOpenChannelDialog,
}: DeclarationChannelCardProps) {
  const t = useTranslations('declaration');

  return (
    <Card>
      <CardHeader className="pb-3 border-b flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-semibold">{t('channel.title')}</CardTitle>
        {file.customs_channel && (
          <StatusBadge
            variant={
              file.customs_channel === 'green'
                ? 'success'
                : file.customs_channel === 'orange'
                  ? 'warning'
                  : 'destructive'
            }
            dot
          >
            {t(`channel.names.${file.customs_channel}`)}
          </StatusBadge>
        )}
      </CardHeader>

      <CardContent className="pt-4 text-xs space-y-4">
        {!file.customs_channel ? (
          <div className="rounded-lg border border-dashed p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-muted/20">
            <div className="space-y-1">
              <p className="font-medium text-foreground">{t('channel.unknown')}</p>
              <p className="text-muted-foreground">{t('channel.unknownHelp')}</p>
            </div>
            {isOpen && (
              <Button
                type="button"
                disabled={!canChangeStage}
                onClick={onOpenChannelDialog}
                className="shrink-0 text-xs"
              >
                {t('channel.recordButton')}
              </Button>
            )}
          </div>
        ) : (
          <div className="p-4 rounded-lg border bg-muted/20 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    'size-3 rounded-full shrink-0',
                    file.customs_channel === 'green'
                      ? 'bg-success'
                      : file.customs_channel === 'orange'
                        ? 'bg-warning'
                        : 'bg-destructive',
                  )}
                />
                <span className="font-semibold text-foreground text-sm">
                  {t(`channel.labels.${file.customs_channel}`)}
                </span>
              </div>

              {isOpen && canChangeStage && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onOpenChannelDialog}
                  className="text-xs h-7"
                >
                  {t('channel.changeButton')}
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-muted-foreground pt-1 border-t">
              <div>
                <span className="block">{t('channel.recordedOn')}:</span>
                <span className="font-medium text-foreground">
                  {file.channel_recorded_on ? formatDateDz(file.channel_recorded_on) : '—'}
                </span>
              </div>
              {file.customs_channel !== 'green' && (
                <div>
                  <span className="block">{t('channel.inspectionOn')}:</span>
                  <span className="font-medium text-foreground">
                    {file.inspection_on
                      ? formatDateDz(file.inspection_on)
                      : t('channel.notScheduled')}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
