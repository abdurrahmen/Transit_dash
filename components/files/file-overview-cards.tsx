'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Calculator, FileCheck2, Landmark, Ship } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, formatMoney } from '@/lib/format';
import type { Locale } from '@/lib/i18n/locale';
import type { ShippingFileDetail } from './file-detail-types';
import { FileCustomsCard, type CustomsDateField } from './file-customs-card';

interface FileOverviewCardsProps {
  file: ShippingFileDetail;
  isOpen: boolean;
  locale: Locale;
  canUpdate: boolean;
  canChangeStage: boolean;
  onSetTodayArrival: () => void;
  onSetTodayCustoms: (field: CustomsDateField) => void;
  onOpenCalculator: () => void;
  onOpenDeliveryOrder: () => void;
  onOpenChannel: () => void;
}

function DetailField({
  label,
  value,
  mono = false,
  bold = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
  bold?: boolean;
}) {
  return (
    <div>
      <span className="text-muted-foreground block">{label}</span>
      <span
        className={`${mono ? 'font-mono ' : ''}${bold ? 'font-semibold' : 'font-medium'} text-foreground`}
      >
        {value}
      </span>
    </div>
  );
}

export function FileOverviewCards({
  file,
  isOpen,
  locale,
  canUpdate,
  canChangeStage,
  onSetTodayArrival,
  onSetTodayCustoms,
  onOpenCalculator,
  onOpenDeliveryOrder,
  onOpenChannel,
}: FileOverviewCardsProps) {
  const t = useTranslations('files.detail');
  const tCommon = useTranslations('common');

  return (
    <>
      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <Ship className="size-4 text-primary" />
            <CardTitle className="text-sm font-semibold">{t('shipment.title')}</CardTitle>
          </div>
          {isOpen && canUpdate && (
            <Button asChild variant="ghost" size="sm" className="h-7 text-xs">
              <Link href={`/files/${file.id}/edit`}>{tCommon('edit')}</Link>
            </Button>
          )}
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
          <DetailField label={t('shipment.blNumber')} value={file.bill_of_lading_no || '—'} mono />
          <DetailField label={t('shipment.shippingLine')} value={file.shipping_line || '—'} />
          <DetailField label={t('shipment.vesselName')} value={file.vessel_name || '—'} />
          <DetailField
            label={t('shipment.ports')}
            value={`${file.loading_port || '—'} → ${file.discharge_port || '—'}`}
          />
          <DetailField
            label={t('shipment.originIncoterm')}
            value={`${file.origin_country || '—'} ${file.incoterm ? `(${file.incoterm})` : ''}`.trim()}
          />
          <DetailField
            label={t('shipment.expectedArrival')}
            value={file.expected_arrival_on ? formatDate(file.expected_arrival_on, 'short', locale) : '—'}
            mono
          />
          <div className="sm:col-span-2 md:col-span-3 pt-2 border-t flex items-center justify-between">
            <div>
              <span className="text-muted-foreground me-2">{t('shipment.arrivedOn')}:</span>
              <span className="font-mono font-semibold text-foreground">
                {file.arrived_on ? formatDate(file.arrived_on, 'short', locale) : tCommon('none')}
              </span>
            </div>
            {!file.arrived_on && isOpen && canUpdate && (
              <Button type="button" variant="outline" size="sm" onClick={onSetTodayArrival} className="text-xs h-7">
                {t('setToday')}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <Landmark className="size-4 text-primary" />
            <CardTitle className="text-sm font-semibold">{t('bank.title')}</CardTitle>
          </div>
          <div className="flex items-center gap-1.5">
            <Button type="button" variant="outline" size="sm" onClick={onOpenCalculator} className="h-7 text-xs flex items-center gap-1.5">
              <Calculator className="size-3.5 text-primary" />
              <span>{t('bank.simulateDuties')}</span>
            </Button>
            {isOpen && canUpdate && (
              <Button asChild variant="ghost" size="sm" className="h-7 text-xs">
                <Link href={`/files/${file.id}/edit`}>{tCommon('edit')}</Link>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
          <DetailField label={t('bank.domiciliationRef')} value={file.domiciliation_ref || '—'} mono />
          <DetailField label={t('bank.bank')} value={file.domiciliation_bank || '—'} />
          <DetailField label={t('bank.invoiceNo')} value={file.invoice_no || '—'} mono />
          <DetailField
            label={t('bank.invoiceAmount')}
            value={
              file.invoice_amount
                ? `${formatMoney(file.invoice_amount, locale)} ${file.invoice_currency || 'DZD'}`
                : '—'
            }
            mono
            bold
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <FileCheck2 className="size-4 text-primary" />
            <CardTitle className="text-sm font-semibold">{t('deliveryOrder.title')}</CardTitle>
          </div>
          {isOpen && canUpdate && (
            <Button type="button" variant="outline" size="sm" onClick={onOpenDeliveryOrder} className="h-7 text-xs">
              {file.delivery_order_no ? tCommon('edit') : t('deliveryOrder.recordButton')}
            </Button>
          )}
        </CardHeader>
        <CardContent className="text-xs">
          {file.delivery_order_no ? (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-muted-foreground block">{t('deliveryOrder.number')}</span>
                <span className="font-mono font-bold text-foreground text-sm">{file.delivery_order_no}</span>
              </div>
              <DetailField
                label={t('deliveryOrder.receivedOn')}
                value={
                  file.delivery_order_received_on
                    ? formatDate(file.delivery_order_received_on, 'short', locale)
                    : '—'
                }
                mono
              />
            </div>
          ) : (
            <p className="text-muted-foreground italic">{t('deliveryOrder.notRecordedNotice')}</p>
          )}
        </CardContent>
      </Card>

      <FileCustomsCard
        file={file}
        isOpen={isOpen}
        locale={locale}
        canUpdate={canUpdate}
        canChangeStage={canChangeStage}
        onSetTodayCustoms={onSetTodayCustoms}
        onOpenChannel={onOpenChannel}
      />
    </>
  );
}
