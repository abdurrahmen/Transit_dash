'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import {
  Calculator,
  Copy,
  Check,
  RotateCcw,
  ExternalLink,
  Info,
  DollarSign,
  Receipt,
  FileSpreadsheet,
  Layers,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatMoney } from '@/lib/format/money';
import { formatPercentage } from '@/lib/format/numbers';
import {
  CUSTOMS_CURRENCIES,
  TARIFF_DD_RATES,
  TARIFF_TVA_RATES,
  TARIFF_DAPS_RATES,
  DEFAULT_COMPUTER_FEE,
  calculateCustomsDuties,
  formatCustomsQuoteText,
  type DutyCalculationInput,
} from '@/lib/domain/duty-calculator';
import { buildWhatsAppLink } from '@/lib/domain/whatsapp';

export interface DutyCalculatorProps {
  initialInvoiceAmount?: number | null;
  initialCurrency?: string | null;
  fileNumber?: string | null;
  clientName?: string | null;
  goodsDescription?: string | null;
  firmName?: string | null;
  compact?: boolean;
}

export function DutyCalculator({
  initialInvoiceAmount,
  initialCurrency,
  fileNumber,
  clientName,
  goodsDescription,
  firmName,
  compact = false,
}: DutyCalculatorProps) {
  const t = useTranslations('calculator');
  const appLocale = useLocale() as 'fr' | 'ar';
  const isRtl = appLocale === 'ar';

  // Selected currency & exchange rate
  const [currency, setCurrency] = React.useState<string>(initialCurrency || 'EUR');
  const [exchangeRate, setExchangeRate] = React.useState<number>(() => {
    const found = CUSTOMS_CURRENCIES.find((c) => c.code === (initialCurrency || 'EUR'));
    return found ? found.defaultRate : 145.0;
  });

  // Amounts
  const [invoiceAmount, setInvoiceAmount] = React.useState<string>(
    initialInvoiceAmount ? String(initialInvoiceAmount) : '10000'
  );
  const [freightDzd, setFreightDzd] = React.useState<string>('0');
  const [insuranceDzd, setInsuranceDzd] = React.useState<string>('0');

  // Customs tax rates
  const [ddRate, setDdRate] = React.useState<number>(30); // Default 30%
  const [tvaRate, setTvaRate] = React.useState<number>(19); // Default 19%
  const [dapsRate, setDapsRate] = React.useState<number>(0); // Default 0%
  const [csRate, setCsRate] = React.useState<number>(2); // Default 2%
  const [computerFee, setComputerFee] = React.useState<number>(DEFAULT_COMPUTER_FEE);

  // Quote language toggle & copy state
  const [quoteLocale, setQuoteLocale] = React.useState<'fr' | 'ar'>(appLocale);
  const [copied, setCopied] = React.useState<boolean>(false);

  // When currency changes, update exchange rate to default if user hasn't explicitly customized
  const handleCurrencyChange = (newCurrency: string) => {
    setCurrency(newCurrency);
    const found = CUSTOMS_CURRENCIES.find((c) => c.code === newCurrency);
    if (found) {
      setExchangeRate(found.defaultRate);
    }
  };

  // Preset handlers
  const applyPreset = (preset: 'raw' | 'finished' | 'equipment' | 'protected' | 'agricultural') => {
    switch (preset) {
      case 'raw':
        setDdRate(5);
        setTvaRate(19);
        setDapsRate(0);
        setCsRate(2);
        break;
      case 'finished':
        setDdRate(30);
        setTvaRate(19);
        setDapsRate(0);
        setCsRate(2);
        break;
      case 'equipment':
        setDdRate(5);
        setTvaRate(19);
        setDapsRate(0);
        setCsRate(2);
        break;
      case 'protected':
        setDdRate(30);
        setTvaRate(19);
        setDapsRate(60);
        setCsRate(2);
        break;
      case 'agricultural':
        setDdRate(0);
        setTvaRate(9);
        setDapsRate(0);
        setCsRate(0);
        break;
    }
  };

  const handleReset = () => {
    setCurrency('EUR');
    setExchangeRate(145.0);
    setInvoiceAmount('10000');
    setFreightDzd('0');
    setInsuranceDzd('0');
    setDdRate(30);
    setTvaRate(19);
    setDapsRate(0);
    setCsRate(2);
    setComputerFee(DEFAULT_COMPUTER_FEE);
  };

  // Perform calculation
  const calcInput: DutyCalculationInput = React.useMemo(
    () => ({
      invoiceAmount: parseFloat(invoiceAmount) || 0,
      currency,
      exchangeRate: Number(exchangeRate) || 1,
      freightDzd: parseFloat(freightDzd) || 0,
      insuranceDzd: parseFloat(insuranceDzd) || 0,
      ddRate,
      tvaRate,
      csRate,
      dapsRate,
      computerFee,
    }),
    [invoiceAmount, currency, exchangeRate, freightDzd, insuranceDzd, ddRate, tvaRate, csRate, dapsRate, computerFee]
  );

  const result = React.useMemo(() => calculateCustomsDuties(calcInput), [calcInput]);

  // Formatted quote text
  const quoteText = React.useMemo(
    () =>
      formatCustomsQuoteText(calcInput, result, {
        fileNumber,
        clientName,
        goodsDescription,
        firmName,
        locale: quoteLocale,
      }),
    [calcInput, result, fileNumber, clientName, goodsDescription, firmName, quoteLocale]
  );

  // Copy quote to clipboard
  const handleCopyQuote = async () => {
    try {
      await navigator.clipboard.writeText(quoteText);
      setCopied(true);
      toast.success(t('quoteCopied'));
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error('Erreur lors de la copie');
    }
  };

  // WhatsApp share
  const handleShareWhatsApp = () => {
    const link = buildWhatsAppLink('', quoteText);
    window.open(link, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6">
      {/* File Context Header if connected to a file */}
      {(fileNumber || clientName) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card p-3">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="size-4 text-primary shrink-0" />
            <span className="text-xs font-semibold text-foreground">
              {t('openInFile')} :
            </span>
            {fileNumber && (
              <Badge variant="outline" className="font-mono text-xs">
                {fileNumber}
              </Badge>
            )}
            {clientName && (
              <span className="text-xs text-muted-foreground truncate max-w-xs">
                {clientName}
              </span>
            )}
          </div>
          {goodsDescription && (
            <span className="text-xs text-muted-foreground italic truncate max-w-sm">
              {goodsDescription}
            </span>
          )}
        </div>
      )}

      {/* Quick Presets Bar */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <Layers className="size-3.5" />
          <span>{t('quickPresets')}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => applyPreset('finished')}
            className={`h-7 text-xs ${ddRate === 30 && dapsRate === 0 && csRate === 2 ? 'border-primary bg-primary/10 text-primary' : ''}`}
          >
            {t('presetFinishedGoods')}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => applyPreset('raw')}
            className={`h-7 text-xs ${ddRate === 5 && dapsRate === 0 ? 'border-primary bg-primary/10 text-primary' : ''}`}
          >
            {t('presetRaw')}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => applyPreset('equipment')}
            className={`h-7 text-xs ${ddRate === 5 && tvaRate === 19 ? 'border-primary bg-primary/10 text-primary' : ''}`}
          >
            {t('presetEquipment')}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => applyPreset('protected')}
            className={`h-7 text-xs ${dapsRate === 60 ? 'border-primary bg-primary/10 text-primary' : ''}`}
          >
            {t('presetProtected')}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => applyPreset('agricultural')}
            className={`h-7 text-xs ${ddRate === 0 ? 'border-primary bg-primary/10 text-primary' : ''}`}
          >
            {t('presetAgricultural')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Inputs Form (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Section 1: Valeur en Douane & Facture */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <DollarSign className="size-4 text-primary" />
                  {t('invoiceSection')}
                </CardTitle>
                <Badge variant="secondary" className="font-mono text-xs">
                  CAF : {formatMoney(result.cafDzd, appLocale)}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Invoice Amount */}
                <div className="space-y-1.5">
                  <Label htmlFor="invoiceAmount" className="text-xs">
                    {t('invoiceAmount')}
                  </Label>
                  <Input
                    id="invoiceAmount"
                    type="number"
                    min="0"
                    step="any"
                    value={invoiceAmount}
                    onChange={(e) => setInvoiceAmount(e.target.value)}
                    className="font-mono text-xs"
                    placeholder="10000"
                  />
                </div>

                {/* Currency */}
                <div className="space-y-1.5">
                  <Label htmlFor="currency" className="text-xs">
                    {t('currency')}
                  </Label>
                  <Select value={currency} onValueChange={handleCurrencyChange}>
                    <SelectTrigger id="currency" className="text-xs font-mono">
                      <SelectValue placeholder={t('currencyPlaceholder')} />
                    </SelectTrigger>
                    <SelectContent>
                      {CUSTOMS_CURRENCIES.map((c) => (
                        <SelectItem key={c.code} value={c.code} className="text-xs">
                          {isRtl ? c.nameAr : c.nameFr}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Customs Exchange Rate */}
                <div className="space-y-1.5">
                  <Label htmlFor="exchangeRate" className="text-xs">
                    {t('exchangeRate')}
                  </Label>
                  <Input
                    id="exchangeRate"
                    type="number"
                    min="0"
                    step="0.01"
                    value={exchangeRate}
                    onChange={(e) => setExchangeRate(parseFloat(e.target.value) || 0)}
                    className="font-mono text-xs"
                  />
                </div>

                {/* Freight */}
                <div className="space-y-1.5">
                  <Label htmlFor="freightDzd" className="text-xs">
                    {t('freightDzd')}
                  </Label>
                  <Input
                    id="freightDzd"
                    type="number"
                    min="0"
                    step="100"
                    value={freightDzd}
                    onChange={(e) => setFreightDzd(e.target.value)}
                    className="font-mono text-xs"
                    placeholder="0"
                  />
                </div>

                {/* Insurance */}
                <div className="space-y-1.5">
                  <Label htmlFor="insuranceDzd" className="text-xs">
                    {t('insuranceDzd')}
                  </Label>
                  <Input
                    id="insuranceDzd"
                    type="number"
                    min="0"
                    step="100"
                    value={insuranceDzd}
                    onChange={(e) => setInsuranceDzd(e.target.value)}
                    className="font-mono text-xs"
                    placeholder="0"
                  />
                </div>
              </div>

              {/* Converted Invoice Preview */}
              <div className="flex items-center justify-between rounded-md bg-muted/50 p-2 text-xs">
                <span className="text-muted-foreground">{t('invoiceDzd')}</span>
                <span className="font-mono font-medium text-foreground">
                  {formatMoney(result.invoiceValueDzd, appLocale)}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Section 2: Décompte des Droits & Taxes */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Receipt className="size-4 text-primary" />
                {t('dutiesSection')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Droit de Douane (DD) */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="ddRate" className="text-xs">
                      {t('ddRate')}
                    </Label>
                    <span className="font-mono font-semibold text-primary">
                      {formatMoney(result.ddAmount, appLocale)}
                    </span>
                  </div>
                  <Select
                    value={String(ddRate)}
                    onValueChange={(v) => setDdRate(Number(v))}
                  >
                    <SelectTrigger id="ddRate" className="text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TARIFF_DD_RATES.map((r) => (
                        <SelectItem key={r.value} value={String(r.value)} className="text-xs">
                          {isRtl ? r.labelAr : r.labelFr}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* TVA */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="tvaRate" className="text-xs">
                      {t('tvaRate')}
                    </Label>
                    <span className="font-mono font-semibold text-primary">
                      {formatMoney(result.tvaAmount, appLocale)}
                    </span>
                  </div>
                  <Select
                    value={String(tvaRate)}
                    onValueChange={(v) => setTvaRate(Number(v))}
                  >
                    <SelectTrigger id="tvaRate" className="text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TARIFF_TVA_RATES.map((r) => (
                        <SelectItem key={r.value} value={String(r.value)} className="text-xs">
                          {isRtl ? r.labelAr : r.labelFr}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* DAPS Rate */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="dapsRate" className="text-xs">
                      {t('dapsRate')}
                    </Label>
                    {result.dapsAmount > 0 && (
                      <span className="font-mono text-xs text-primary">
                        {formatMoney(result.dapsAmount, appLocale)}
                      </span>
                    )}
                  </div>
                  <Select
                    value={String(dapsRate)}
                    onValueChange={(v) => setDapsRate(Number(v))}
                  >
                    <SelectTrigger id="dapsRate" className="text-xs font-mono">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TARIFF_DAPS_RATES.map((r) => (
                        <SelectItem key={r.value} value={String(r.value)} className="text-xs">
                          {isRtl ? r.labelAr : r.labelFr}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* CS Rate (2% CNR) */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="csRate" className="text-xs">
                      {t('csRate')}
                    </Label>
                    {result.csAmount > 0 && (
                      <span className="font-mono text-xs text-primary">
                        {formatMoney(result.csAmount, appLocale)}
                      </span>
                    )}
                  </div>
                  <Select
                    value={String(csRate)}
                    onValueChange={(v) => setCsRate(Number(v))}
                  >
                    <SelectTrigger id="csRate" className="text-xs font-mono">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2" className="text-xs">2% (CNR Standard)</SelectItem>
                      <SelectItem value="0" className="text-xs">0% (Exonéré)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Computer Fee (RID) */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="computerFee" className="text-xs">
                      {t('computerFee')}
                    </Label>
                  </div>
                  <Input
                    id="computerFee"
                    type="number"
                    min="0"
                    step="100"
                    value={computerFee}
                    onChange={(e) => setComputerFee(parseFloat(e.target.value) || 0)}
                    className="font-mono text-xs"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Live Summary & Quotation (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="border-primary/20 bg-card">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Calculator className="size-4 text-primary" />
                  {t('resultsSection')}
                </CardTitle>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant={quoteLocale === 'fr' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setQuoteLocale('fr')}
                    className="h-6 px-2 text-xs"
                  >
                    FR
                  </Button>
                  <Button
                    type="button"
                    variant={quoteLocale === 'ar' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setQuoteLocale('ar')}
                    className="h-6 px-2 text-xs"
                  >
                    عربي
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              {/* Highlight Banner: Total Quittance */}
              <div className="rounded-lg bg-primary/10 border border-primary/20 p-4 text-center space-y-1">
                <span className="text-xs font-medium text-muted-foreground block">
                  {t('totalDuties')}
                </span>
                <span className="text-xl sm:text-2xl font-mono font-bold text-primary block">
                  {formatMoney(result.totalDutiesAndTaxes, appLocale)}
                </span>
                <span className="text-xs text-muted-foreground block">
                  {t('effectiveRate')} : {formatPercentage(result.effectiveTaxRate / 100, appLocale, 1)}
                </span>
              </div>

              {/* Total Landed Cost */}
              <div className="rounded-lg bg-muted/40 p-3 space-y-1">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground font-medium">
                    {t('totalLandedCost')}
                  </span>
                  <span className="text-sm font-mono font-bold text-foreground">
                    {formatMoney(result.totalLandedCost, appLocale)}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground block">
                  {t('totalLandedCostDesc')}
                </span>
              </div>

              {/* Breakdown List */}
              <div className="divide-y divide-border rounded-lg border border-border">
                <div className="flex justify-between p-2 text-xs">
                  <span className="text-muted-foreground">{t('cafValue')}</span>
                  <span className="font-mono font-medium">{formatMoney(result.cafDzd, appLocale)}</span>
                </div>
                <div className="flex justify-between p-2 text-xs">
                  <span className="text-muted-foreground">DD ({result.ddRate}%)</span>
                  <span className="font-mono font-medium">{formatMoney(result.ddAmount, appLocale)}</span>
                </div>
                {result.dapsAmount > 0 && (
                  <div className="flex justify-between p-2 text-xs">
                    <span className="text-muted-foreground">DAPS ({result.dapsRate}%)</span>
                    <span className="font-mono font-medium">{formatMoney(result.dapsAmount, appLocale)}</span>
                  </div>
                )}
                {result.csAmount > 0 && (
                  <div className="flex justify-between p-2 text-xs">
                    <span className="text-muted-foreground">CS ({result.csRate}%)</span>
                    <span className="font-mono font-medium">{formatMoney(result.csAmount, appLocale)}</span>
                  </div>
                )}
                <div className="flex justify-between p-2 text-xs">
                  <span className="text-muted-foreground">TVA ({result.tvaRate}%)</span>
                  <span className="font-mono font-medium">{formatMoney(result.tvaAmount, appLocale)}</span>
                </div>
                <div className="flex justify-between p-2 text-xs">
                  <span className="text-muted-foreground">RID (Informatique)</span>
                  <span className="font-mono font-medium">{formatMoney(result.computerFee, appLocale)}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-2">
                <Button
                  type="button"
                  variant="default"
                  onClick={handleCopyQuote}
                  className="w-full text-xs flex items-center justify-center gap-2"
                >
                  {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  {t('copyQuote')}
                </Button>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleShareWhatsApp}
                    className="flex-1 text-xs flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="size-3.5" />
                    {t('shareWhatsApp')}
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={handleReset}
                    title={t('reset')}
                    className="shrink-0 h-9 w-9 text-muted-foreground hover:text-foreground"
                  >
                    <RotateCcw className="size-4" />
                  </Button>
                </div>
              </div>

              <div className="flex items-start gap-1.5 pt-1 text-xs text-muted-foreground">
                <Info className="size-3.5 shrink-0 mt-0.5" />
                <span className="italic">{t('disclaimer')}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
