'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { AlertCircle, RefreshCw, Save } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { ShippingFileDetail } from './file-detail-view';
import {
  updateFileShipmentAction,
  updateFileBankAction,
  updateFileCustomsAction,
} from '@/app/(app)/files/actions/crud';

interface FileEditFormProps {
  file: ShippingFileDetail;
}

export function FileEditForm({ file }: FileEditFormProps) {
  const router = useRouter();
  const t = useTranslations('files.edit');
  const tDetail = useTranslations('files.detail');
  const tFileErrors = useTranslations('files.errors');
  const tCommon = useTranslations('common');

  // Shipment fields
  const [billOfLadingNo, setBillOfLadingNo] = React.useState(file.bill_of_lading_no || '');
  const [shippingLine, setShippingLine] = React.useState(file.shipping_line || '');
  const [vesselName, setVesselName] = React.useState(file.vessel_name || '');
  const [loadingPort, setLoadingPort] = React.useState(file.loading_port || '');
  const [dischargePort, setDischargePort] = React.useState(file.discharge_port || '');
  const [originCountry, setOriginCountry] = React.useState(file.origin_country || '');
  const [incoterm, setIncoterm] = React.useState(file.incoterm || '');
  const [expectedArrivalOn, setExpectedArrivalOn] = React.useState(file.expected_arrival_on || '');
  const [arrivedOn, setArrivedOn] = React.useState(file.arrived_on || '');

  // Bank fields
  const [domiciliationRef, setDomiciliationRef] = React.useState(file.domiciliation_ref || '');
  const [domiciliationBank, setDomiciliationBank] = React.useState(file.domiciliation_bank || '');
  const [invoiceNo, setInvoiceNo] = React.useState(file.invoice_no || '');
  const [invoiceAmount, setInvoiceAmount] = React.useState(
    file.invoice_amount ? String(file.invoice_amount) : ''
  );
  const [invoiceCurrency, setInvoiceCurrency] = React.useState(file.invoice_currency || 'DZD');

  // Customs dates & notes
  const [declarationNotes, setDeclarationNotes] = React.useState(file.declaration_notes || '');
  const [inspectionOn, setInspectionOn] = React.useState(file.inspection_on || '');
  const [dutiesSettledOn, setDutiesSettledOn] = React.useState(file.duties_settled_on || '');
  const [releasedOn, setReleasedOn] = React.useState(file.released_on || '');
  const [removedOn, setRemovedOn] = React.useState(file.removed_on || '');
  const [deliveredOn, setDeliveredOn] = React.useState(file.delivered_on || '');

  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [conflict, setConflict] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setConflict(false);

    try {
      // 1. Update Shipment
      const resShipment = await updateFileShipmentAction(file.id, file.updated_at, {
        billOfLadingNo,
        shippingLine,
        vesselName,
        loadingPort,
        dischargePort,
        originCountry,
        incoterm,
        expectedArrivalOn: expectedArrivalOn || null,
        arrivedOn: arrivedOn || null,
      });

      const conflictMsg = tFileErrors('conflict');

      if (!resShipment.ok) {
        if (resShipment.error === conflictMsg) {
          setConflict(true);
        } else {
          setError(resShipment.error || tCommon('error'));
        }
        return;
      }

      // 2. Update Bank
      const resBank = await updateFileBankAction(file.id, file.updated_at, {
        domiciliationRef,
        domiciliationBank,
        invoiceNo,
        invoiceAmount: invoiceAmount ? parseFloat(invoiceAmount) : null,
        invoiceCurrency,
      });

      if (!resBank.ok) {
        if (resBank.error === conflictMsg) {
          setConflict(true);
        } else {
          setError(resBank.error || tCommon('error'));
        }
        return;
      }

      // 3. Update Customs
      const resCustoms = await updateFileCustomsAction(file.id, file.updated_at, {
        declarationNotes,
        inspectionOn: inspectionOn || null,
        dutiesSettledOn: dutiesSettledOn || null,
        releasedOn: releasedOn || null,
        removedOn: removedOn || null,
        deliveredOn: deliveredOn || null,
      });

      if (!resCustoms.ok) {
        if (resCustoms.error === conflictMsg) {
          setConflict(true);
        } else {
          setError(resCustoms.error || tCommon('error'));
        }
        return;
      }

      router.push(`/files/${file.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : tCommon('error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Conflict Notice */}
      {conflict && (
        <Alert className="border-warning bg-warning-subtle text-warning-subtle-foreground">
          <AlertCircle className="size-4 shrink-0" />
          <AlertDescription className="flex items-center justify-between text-xs">
            <span>{t('conflictNotice')}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => router.refresh()}
              className="h-7 text-xs gap-1 ms-3"
            >
              <RefreshCw className="size-3" />
              <span>{tCommon('reload')}</span>
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {error && !conflict && (
        <Alert className="border-destructive bg-destructive-subtle text-destructive-subtle-foreground">
          <AlertCircle className="size-4 shrink-0" />
          <AlertDescription className="text-xs">{error}</AlertDescription>
        </Alert>
      )}

      {/* Shipment Section */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">{tDetail('shipment.title')}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1.5">
            <Label htmlFor="bl-no">{tDetail('shipment.blNumber')}</Label>
            <Input
              id="bl-no"
              value={billOfLadingNo}
              onChange={(e) => setBillOfLadingNo(e.target.value)}
              className="font-mono text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="shipping-line">{tDetail('shipment.shippingLine')}</Label>
            <Input
              id="shipping-line"
              value={shippingLine}
              onChange={(e) => setShippingLine(e.target.value)}
              className="text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="vessel-name">{tDetail('shipment.vesselName')}</Label>
            <Input
              id="vessel-name"
              value={vesselName}
              onChange={(e) => setVesselName(e.target.value)}
              className="text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="loading-port">{tDetail('shipment.loadingPort')}</Label>
            <Input
              id="loading-port"
              value={loadingPort}
              onChange={(e) => setLoadingPort(e.target.value)}
              className="text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="discharge-port">{tDetail('shipment.dischargePort')}</Label>
            <Input
              id="discharge-port"
              value={dischargePort}
              onChange={(e) => setDischargePort(e.target.value)}
              className="text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="origin-country">{tDetail('shipment.originCountry')}</Label>
            <Input
              id="origin-country"
              value={originCountry}
              onChange={(e) => setOriginCountry(e.target.value)}
              className="text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="incoterm">{tDetail('shipment.incoterm')}</Label>
            <Input
              id="incoterm"
              value={incoterm}
              onChange={(e) => setIncoterm(e.target.value.toUpperCase())}
              placeholder={t('incotermPlaceholder')}
              className="font-mono text-sm uppercase"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="expected-arrival">{tDetail('shipment.expectedArrival')}</Label>
            <Input
              id="expected-arrival"
              type="date"
              value={expectedArrivalOn}
              onChange={(e) => setExpectedArrivalOn(e.target.value)}
              className="font-mono text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="arrived-on">{tDetail('shipment.arrivedOn')}</Label>
            <Input
              id="arrived-on"
              type="date"
              value={arrivedOn}
              onChange={(e) => setArrivedOn(e.target.value)}
              className="font-mono text-sm"
            />
          </div>
        </CardContent>
      </Card>

      {/* Bank Section */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">{tDetail('bank.title')}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1.5">
            <Label htmlFor="domiciliation-ref">{tDetail('bank.domiciliationRef')}</Label>
            <Input
              id="domiciliation-ref"
              value={domiciliationRef}
              onChange={(e) => setDomiciliationRef(e.target.value)}
              className="font-mono text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="domiciliation-bank">{tDetail('bank.bank')}</Label>
            <Input
              id="domiciliation-bank"
              value={domiciliationBank}
              onChange={(e) => setDomiciliationBank(e.target.value)}
              className="text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="invoice-no">{tDetail('bank.invoiceNo')}</Label>
            <Input
              id="invoice-no"
              value={invoiceNo}
              onChange={(e) => setInvoiceNo(e.target.value)}
              className="font-mono text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="invoice-amount">{tDetail('bank.invoiceAmount')}</Label>
            <Input
              id="invoice-amount"
              type="number"
              step="0.01"
              min="0"
              value={invoiceAmount}
              onChange={(e) => setInvoiceAmount(e.target.value)}
              className="font-mono text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="invoice-currency">{tDetail('bank.invoiceCurrency')}</Label>
            <Input
              id="invoice-currency"
              value={invoiceCurrency}
              onChange={(e) => setInvoiceCurrency(e.target.value.toUpperCase())}
              maxLength={3}
              placeholder={t('currencyPlaceholder')}
              className="font-mono text-sm uppercase"
            />
          </div>
        </CardContent>
      </Card>

      {/* Customs & Release Section */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">{tDetail('customs.title')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="inspection-date">{tDetail('customs.inspectionDate')}</Label>
              <Input
                id="inspection-date"
                type="date"
                value={inspectionOn}
                onChange={(e) => setInspectionOn(e.target.value)}
                className="font-mono text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="duties-date">{tDetail('customs.dutiesDate')}</Label>
              <Input
                id="duties-date"
                type="date"
                value={dutiesSettledOn}
                onChange={(e) => setDutiesSettledOn(e.target.value)}
                className="font-mono text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="released-date">{tDetail('customs.releasedDate')}</Label>
              <Input
                id="released-date"
                type="date"
                value={releasedOn}
                onChange={(e) => setReleasedOn(e.target.value)}
                className="font-mono text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="removed-date">{tDetail('customs.removedDate')}</Label>
              <Input
                id="removed-date"
                type="date"
                value={removedOn}
                onChange={(e) => setRemovedOn(e.target.value)}
                className="font-mono text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="delivered-date">{tDetail('customs.deliveredDate')}</Label>
              <Input
                id="delivered-date"
                type="date"
                value={deliveredOn}
                onChange={(e) => setDeliveredOn(e.target.value)}
                className="font-mono text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5 pt-2">
            <Label htmlFor="declaration-notes">{tDetail('declaration.notes')}</Label>
            <Textarea
              id="declaration-notes"
              value={declarationNotes}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setDeclarationNotes(e.target.value)}
              className="text-sm min-h-[80px]"
              placeholder={t('declarationNotesPlaceholder')}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-3 pt-4 border-t">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={loading}
        >
          {tCommon('cancel')}
        </Button>
        <Button type="submit" disabled={loading} className="gap-1.5">
          <Save className="size-4" />
          <span>{loading ? tCommon('loading') : tCommon('save')}</span>
        </Button>
      </div>
    </form>
  );
}
