'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { StatusBadge } from '@/components/ui/status-badge';
import {
  Download,
  Copy,
  Check,
  FileCode,
  FileSpreadsheet,
  FileText,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Building2,
  Ship,
  Boxes,
  ScrollText,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatNumber } from '@/lib/format/numbers';
import {
  CUSTOMS_OFFICES,
  resolveCustomsOffice,
  validateD10Declaration,
  generateAlcesXml,
  generateSigadCsv,
  formatD10TechnicalSheet,
  type CustomsDeclarationData,
} from '@/lib/domain/customs-declaration';
import type { ShippingFileDetail } from './file-detail-view';
import type { ContainerRow } from './containers-manager';

interface AlcesExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  file: ShippingFileDetail;
  containers: ContainerRow[];
  firmName?: string | null;
}

function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function AlcesExportDialog({
  open,
  onOpenChange,
  file,
  containers,
  firmName,
}: AlcesExportDialogProps) {
  const t = useTranslations('customsExport');
  const locale = useLocale() as 'fr' | 'ar';
  const isAr = locale === 'ar';

  const defaultOffice = React.useMemo(
    () => resolveCustomsOffice(file.discharge_port),
    [file.discharge_port]
  );

  const [officeOverride, setOfficeOverride] = React.useState<{
    port: string | null | undefined;
    code: string;
  } | null>(null);
  const selectedOfficeCode =
    officeOverride && officeOverride.port === file.discharge_port
      ? officeOverride.code
      : defaultOffice.code;
  const [copied, setCopied] = React.useState<boolean>(false);

  // Construct declaration model
  const declarationData: CustomsDeclarationData = React.useMemo(() => {
    const office =
      CUSTOMS_OFFICES.find((o) => o.code === selectedOfficeCode) || defaultOffice;

    const grossWeight = containers.reduce((sum, c) => sum + (c.weight_kg || 0), 0);
    const totalInvoice = file.invoice_amount || 0;
    const currency = file.invoice_currency || 'EUR';
    const exchangeRate =
      currency === 'USD' ? 134 : currency === 'CNY' ? 18.5 : currency === 'DZD' ? 1 : 145;
    const estimatedCaf = totalInvoice > 0 ? totalInvoice * exchangeRate : 0;

    return {
      fileId: file.id,
      fileNumber: file.number,
      declarationNo: file.declaration_no,
      declarationStatus: file.declaration_status,
      declarationLodgedOn: file.declaration_lodged_on,
      customsChannel: file.customs_channel,
      regimeCode: '10',
      regimeLabelFr: 'Mise à la consommation directe (D10)',
      regimeLabelAr: 'وضع للاستهلاك المباشر (D10)',
      customsOffice: office,
      client: {
        name: file.client_name,
        legalForm: file.client_legal_form,
        nif: file.client_nif,
        nis: file.client_nis,
        tradeRegisterNo: file.client_trade_register_no,
        taxArticle: file.client_tax_article,
        address: file.client_address,
        city: file.client_city,
        wilaya: file.client_wilaya,
        phone: file.client_phone,
      },
      declarant: {
        name: firmName || 'Cabinet Transitaire',
        licenceReference: file.firm_licence_reference || 'AGR-DOUANE-2021/458',
        address: file.firm_address,
        city: file.firm_city,
        phone: file.firm_phone,
      },
      transport: {
        mode: 'Maritime',
        modeCode: '1',
        vesselName: file.vessel_name,
        shippingLine: file.shipping_line,
        billOfLadingNo: file.bill_of_lading_no,
        loadingPort: file.loading_port,
        dischargePort: file.discharge_port,
        arrivedOn: file.arrived_on,
        deliveryOrderNo: file.delivery_order_no,
        deliveryOrderReceivedOn: file.delivery_order_received_on,
        domiciliationBank: file.domiciliation_bank,
        domiciliationRef: file.domiciliation_ref,
      },
      containers: containers.map((c) => ({
        containerNo: c.container_no,
        containerType: c.container_type,
        sealNo: c.seal_no,
        weightKg: c.weight_kg,
      })),
      items: [
        {
          itemNo: 1,
          description: file.goods_description || 'Marchandises diverses',
          hsCode: '8471.30.00',
          productFamily: file.product_family_name,
          originCountry: file.origin_country || 'Chine (CN)',
          invoiceCurrency: currency,
          invoiceAmount: totalInvoice,
          cafDzd: estimatedCaf,
          grossWeightKg: grossWeight,
          netWeightKg: grossWeight > 0 ? Math.round(grossWeight * 0.9) : 0,
          packageCount: containers.length || 1,
          ddRate: 5,
          tvaRate: 19,
        },
      ],
      summary: {
        totalContainers: containers.length,
        totalGrossWeightKg: grossWeight,
        totalInvoiceAmount: totalInvoice,
        invoiceCurrency: currency,
        estimatedCafDzd: estimatedCaf,
      },
    };
  }, [file, containers, firmName, selectedOfficeCode, defaultOffice]);

  // Validation
  const validation = React.useMemo(
    () => validateD10Declaration(declarationData),
    [declarationData]
  );

  // File downloads
  const handleDownloadXml = () => {
    const xml = generateAlcesXml(declarationData);
    const cleanNum = file.number.replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `ALCES_D10_${cleanNum}.xml`;
    downloadBlob(xml, filename, 'application/xml;charset=utf-8');
    toast.success(`${t('actions.downloadXml')} — ${filename}`);
  };

  const handleDownloadCsv = () => {
    const csv = generateSigadCsv(declarationData);
    const cleanNum = file.number.replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `SIGAD_D10_${cleanNum}.csv`;
    downloadBlob(csv, filename, 'text/csv;charset=utf-8');
    toast.success(`${t('actions.downloadCsv')} — ${filename}`);
  };

  const handleCopySheet = async () => {
    const sheet = formatD10TechnicalSheet(declarationData, isAr ? 'ar' : 'fr');
    await navigator.clipboard.writeText(sheet);
    setCopied(true);
    toast.success(t('actions.copiedToast'));
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <DialogTitle className="text-base sm:text-lg font-semibold flex items-center gap-2">
              <ScrollText className="size-5 text-primary" />
              <span>{t('title')}</span>
            </DialogTitle>
            <StatusBadge variant="teal" dot>
              {file.number}
            </StatusBadge>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            {t('description')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2 text-xs">
          {/* Top Options Bar: Customs Office & Regime */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg border bg-muted/20">
            <div>
              <Label htmlFor="customs-office-select" className="text-xs font-medium mb-1.5 block">
                {t('customsOffice')}
              </Label>
              <Select
                value={selectedOfficeCode}
                onValueChange={(code) =>
                  setOfficeOverride({ port: file.discharge_port, code })
                }
              >
                <SelectTrigger id="customs-office-select" className="text-xs h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  {CUSTOMS_OFFICES.map((office) => (
                    <SelectItem key={office.code} value={office.code} className="text-xs">
                      <span className="font-mono font-semibold me-2">[{office.code}]</span>
                      <span>{isAr ? office.nameAr : office.nameFr}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-medium mb-1.5 block">{t('regime')}</Label>
              <div className="h-8 px-3 rounded-md border bg-background flex items-center text-xs font-medium text-foreground">
                <span className="size-2 rounded-full bg-primary me-2 shrink-0" />
                <span className="truncate">{t('regimeD10')}</span>
              </div>
            </div>
          </div>

          {/* Validation & Compliance Banner */}
          {validation.isValid && !validation.hasWarnings && (
            <div className="p-3 rounded-lg border border-success/30 bg-success-subtle flex items-start gap-2.5 text-success-subtle-foreground">
              <CheckCircle2 className="size-4 shrink-0 mt-0.5 text-success" />
              <div>
                <p className="font-semibold text-xs">{t('validationTitle')}</p>
                <p className="text-xs mt-0.5">{t('readyForExport')}</p>
              </div>
            </div>
          )}

          {validation.errors.length > 0 && (
            <div className="p-3 rounded-lg border border-destructive/30 bg-destructive-subtle flex items-start gap-2.5 text-destructive-subtle-foreground">
              <AlertCircle className="size-4 shrink-0 mt-0.5 text-destructive" />
              <div className="space-y-1">
                <p className="font-semibold text-xs">{t('missingRequiredFields')}</p>
                <ul className="list-disc list-inside space-y-0.5 text-xs">
                  {validation.errors.map((err, i) => (
                    <li key={i}>{isAr ? err.messageAr : err.messageFr}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {validation.warnings.length > 0 && (
            <div className="p-3 rounded-lg border border-warning/30 bg-warning-subtle flex items-start gap-2.5 text-warning-subtle-foreground">
              <AlertTriangle className="size-4 shrink-0 mt-0.5 text-warning" />
              <div className="space-y-1">
                <p className="font-semibold text-xs">{t('warningsTitle')}</p>
                <ul className="list-disc list-inside space-y-0.5 text-xs">
                  {validation.warnings.map((warn, i) => (
                    <li key={i}>{isAr ? warn.messageAr : warn.messageFr}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Interactive Preview Tabs */}
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-3 h-8">
              <TabsTrigger value="overview" className="text-xs gap-1.5">
                <FileText className="size-3.5" />
                <span>{t('tabs.overview')}</span>
              </TabsTrigger>
              <TabsTrigger value="xml" className="text-xs gap-1.5">
                <FileCode className="size-3.5" />
                <span>{t('tabs.xml')}</span>
              </TabsTrigger>
              <TabsTrigger value="csv" className="text-xs gap-1.5">
                <FileSpreadsheet className="size-3.5" />
                <span>{t('tabs.csv')}</span>
              </TabsTrigger>
            </TabsList>

            {/* Tab 1: Fiche Technique D10 */}
            <TabsContent value="overview" className="space-y-3 pt-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Importer Info Card */}
                <div className="p-3 rounded-lg border bg-card space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-foreground border-b pb-1.5">
                    <Building2 className="size-4 text-primary" />
                    <span>Destinataire / Importateur</span>
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Raison Sociale:</span>
                      <span className="font-medium text-foreground text-end">{declarationData.client.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">NIF (15 chiffres):</span>
                      <span className="font-mono font-semibold text-foreground text-end">
                        {declarationData.client.nif || '—'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">RC:</span>
                      <span className="font-mono text-muted-foreground text-end">{declarationData.client.tradeRegisterNo || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">NIS:</span>
                      <span className="font-mono text-muted-foreground text-end">{declarationData.client.nis || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Article (AI):</span>
                      <span className="font-mono text-muted-foreground text-end">{declarationData.client.taxArticle || '—'}</span>
                    </div>
                  </div>
                </div>

                {/* Transport & BAD Card */}
                <div className="p-3 rounded-lg border bg-card space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-foreground border-b pb-1.5">
                    <Ship className="size-4 text-primary" />
                    <span>Transport &amp; Connaissement</span>
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Navire:</span>
                      <span className="font-medium text-foreground text-end">{declarationData.transport.vesselName || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Connaissement (B/L):</span>
                      <span className="font-mono font-semibold text-foreground text-end">
                        {declarationData.transport.billOfLadingNo || '—'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Armateur:</span>
                      <span className="text-muted-foreground text-end">{declarationData.transport.shippingLine || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Bon à Délivrer (BAD):</span>
                      <span className="font-mono text-muted-foreground text-end">
                        {declarationData.transport.deliveryOrderNo || 'En attente'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Banque Domiciliation:</span>
                      <span className="text-muted-foreground text-end">{declarationData.transport.domiciliationBank || '—'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Containers List Summary */}
              <div className="p-3 rounded-lg border bg-card space-y-2">
                <div className="flex items-center justify-between border-b pb-1.5">
                  <div className="flex items-center gap-2 font-semibold text-foreground">
                    <Boxes className="size-4 text-primary" />
                    <span>Conteneurs déclarés ({declarationData.containers.length})</span>
                  </div>
                  <span className="text-xs text-muted-foreground font-mono">
                    Total: {formatNumber(declarationData.summary.totalGrossWeightKg, locale)} kg
                  </span>
                </div>
                {declarationData.containers.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-2 text-center">
                    Aucun conteneur rattaché à ce dossier.
                  </p>
                ) : (
                  <div className="divide-y text-xs">
                    {declarationData.containers.map((c, idx) => (
                      <div key={idx} className="py-1.5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-foreground">{c.containerNo}</span>
                          <span className="text-muted-foreground text-[11px]">({c.containerType || '40_HC'})</span>
                        </div>
                        <div className="flex items-center gap-3 text-muted-foreground text-[11px]">
                          <span>Plomb: {c.sealNo || 'SANS PLOMB'}</span>
                          <span>{c.weightKg ? `${formatNumber(c.weightKg, locale)} kg` : '—'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Tab 2: XML Preview */}
            <TabsContent value="xml" className="pt-2">
              <pre className="p-3 rounded-lg border bg-muted/30 text-[11px] font-mono overflow-x-auto max-h-56 leading-relaxed select-all">
                {generateAlcesXml(declarationData)}
              </pre>
            </TabsContent>

            {/* Tab 3: CSV Preview */}
            <TabsContent value="csv" className="pt-2">
              <pre className="p-3 rounded-lg border bg-muted/30 text-[11px] font-mono overflow-x-auto max-h-56 leading-relaxed select-all">
                {generateSigadCsv(declarationData)}
              </pre>
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter className="flex flex-col-reverse sm:flex-row items-center justify-between gap-2 pt-3 border-t">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopySheet}
            className="w-full sm:w-auto text-xs gap-1.5 h-8"
          >
            {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
            <span>{copied ? 'Copié !' : t('actions.copySheet')}</span>
          </Button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadCsv}
              className="flex-1 sm:flex-initial text-xs gap-1.5 h-8"
            >
              <Download className="size-3.5" />
              <span>{t('actions.downloadCsv')}</span>
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={handleDownloadXml}
              className="flex-1 sm:flex-initial text-xs gap-1.5 h-8 font-medium"
            >
              <Download className="size-3.5" />
              <span>{t('actions.downloadXml')}</span>
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
