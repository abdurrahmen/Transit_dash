'use client';

import { useTranslations } from 'next-intl';
import { Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/locale';
import type { ShippingFileDetail } from './file-detail-types';

export type CustomsDateField =
  | 'inspection_on'
  | 'duties_settled_on'
  | 'released_on'
  | 'removed_on'
  | 'delivered_on';

interface FileCustomsCardProps {
  file: ShippingFileDetail;
  isOpen: boolean;
  locale: Locale;
  canUpdate: boolean;
  canChangeStage: boolean;
  onSetTodayCustoms: (field: CustomsDateField) => void;
  onOpenChannel: () => void;
}

export function FileCustomsCard({
  file,
  isOpen,
  locale,
  canUpdate,
  canChangeStage,
  onSetTodayCustoms,
  onOpenChannel,
}: FileCustomsCardProps) {
  const t = useTranslations('files.detail');

  const customsDates: Array<{ field: CustomsDateField; label: string; value: string | null }> = [
    { field: 'inspection_on', label: t('customs.inspectionDate'), value: file.inspection_on },
    { field: 'duties_settled_on', label: t('customs.dutiesDate'), value: file.duties_settled_on },
    { field: 'released_on', label: t('customs.releasedDate'), value: file.released_on },
    { field: 'removed_on', label: t('customs.removedDate'), value: file.removed_on },
    { field: 'delivered_on', label: t('customs.deliveredDate'), value: file.delivered_on },
  ];

  const channelDotClass =
    file.customs_channel === 'green'
      ? 'bg-success'
      : file.customs_channel === 'orange'
        ? 'bg-warning'
        : 'bg-destructive';

  return (
    <Card>
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar className="size-4 text-primary" />
          <CardTitle className="text-sm font-semibold">{t('customs.title')}</CardTitle>
        </div>
        {isOpen && canChangeStage && file.declaration_status === 'lodged' && (
          <Button type="button" variant="outline" size="sm" onClick={onOpenChannel} className="h-7 text-xs">
            {file.customs_channel ? t('customs.changeChannel') : t('customs.recordChannel')}
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4 text-xs">
        <div className="p-3 bg-muted/40 rounded-lg border flex items-center justify-between">
          <div>
            <span className="text-muted-foreground block">{t('customs.channelLabel')}</span>
            {file.customs_channel ? (
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`size-2.5 rounded-full ${channelDotClass}`} />
                <span className="font-semibold capitalize text-foreground">
                  {t(`channel.${file.customs_channel}`)}
                </span>
                {file.channel_recorded_on && (
                  <span className="text-[11px] text-muted-foreground ms-2">
                    ({formatDate(file.channel_recorded_on, 'short', locale)})
                  </span>
                )}
              </div>
            ) : (
              <span className="text-muted-foreground italic">{t('customs.notRecorded')}</span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {customsDates.map(({ field, label, value }) => (
            <div key={field} className="flex items-center justify-between p-2 rounded bg-muted/20 border">
              <div>
                <span className="text-muted-foreground block text-[11px]">{label}</span>
                <span className="font-mono font-medium text-foreground">
                  {value ? formatDate(value, 'short', locale) : '—'}
                </span>
              </div>
              {!value && isOpen && canUpdate && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onSetTodayCustoms(field)}
                  className="text-[11px] h-6 px-2 text-primary"
                >
                  {t('setToday')}
                </Button>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
