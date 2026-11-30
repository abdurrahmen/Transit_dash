'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import {
  Ship,
  Landmark,
  FileCheck2,
  Calendar,
  AlertCircle,
  ExternalLink,
  Clock,
  User,
  MessageSquare,
  Calculator,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/ui/status-badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { StageRail, StageKey } from './stage-rail';
import { FileHeaderActions, AssigneeOption } from './file-header-actions';
import { NextStepCard } from './next-step-card';
import { DeadlineChip } from './deadline-chip';
import { DeliveryOrderDialog } from './delivery-order-dialog';
import { ChannelDialog } from './channel-dialog';
import { ChangeStageDialog } from './change-stage-dialog';
import { WhatsAppShareDialog } from './whatsapp-share-dialog';
import { DutyCalculatorDialog } from '@/components/calculator/duty-calculator-dialog';
import { AlcesExportDialog } from './alces-export-dialog';
import { ContainersManager, ContainerRow } from './containers-manager';
import { NotesThread, FileNoteItem } from './notes-thread';
import { TimelineFeed, TimelineEvent } from './timeline-feed';
import { DeclarationTab } from './declaration-tab';
import { DocumentList, ChecklistRowItem, OtherDocumentItem } from '@/components/documents/document-list';
import type { DocTypeOption } from '@/components/documents/add-document-dialog';
import type { VersionInfo } from '@/components/documents/versions-popover';
import {
  FileAuthorisationsList,
  type FileAuthorisationItem,
} from '@/components/authorisations/file-authorisations-list';
import type {
  AuthorisationClientOption,
  AuthorisationFileOption,
} from '@/components/authorisations/authorisation-sheet';
import { formatDate, todayDz, formatMoney } from '@/lib/format';
import { nextStep } from '@/lib/domain/next-step';
import type { Database } from '@/types/database';
import {
  changeStageAction,
  recordDeliveryOrderAction,
  recordChannelResultAction,
  assignFilesAction,
  closeFileAction,
  cancelFileAction,
  addContainerAction,
  updateContainerAction,
  deleteContainerAction,
  addDeboursAction,
  updateDeboursAction,
  deleteDeboursAction,
  addNoteAction,
  updateFileShipmentAction,
  updateFileCustomsAction,
} from '@/app/(app)/files/actions';
import { DeboursManager } from './debours-manager';
import type { DeboursItem } from '@/lib/domain/debours';

export type ShippingFileDetail = Database['public']['Tables']['shipping_files']['Row'] & {
  client_name: string;
  client_nif?: string | null;
  client_phone?: string | null;
  client_legal_form?: string | null;
  client_trade_register_no?: string | null;
  client_nis?: string | null;
  client_tax_article?: string | null;
  client_address?: string | null;
  client_city?: string | null;
  client_wilaya?: string | null;
  assignee_name?: string | null;
  creator_name?: string | null;
  product_family_name?: string | null;
  lodged_by_name?: string | null;
  firm_licence_reference?: string | null;
  firm_address?: string | null;
  firm_city?: string | null;
  firm_phone?: string | null;
};

export type DeadlineItem = Database['public']['Views']['file_deadlines']['Row'];

interface FileDetailViewProps {
  file: ShippingFileDetail;
  deadlines: DeadlineItem[];
  containers: ContainerRow[];
  debours?: DeboursItem[];
  notes: FileNoteItem[];
  timelineEvents: TimelineEvent[];
  assignees: AssigneeOption[];
  firmName?: string | null;
  canUpdate: boolean;
  canChangeStage: boolean;
  canAssign: boolean;
  canClose: boolean;
  canCancel: boolean;
  canSign: boolean;
  canPrepareDeclarations?: boolean;
  canSignDeclarations?: boolean;
  badRequiredRule?: boolean;
  badRequiredFrom?: string | null;
  undeclaredMayPrepare?: boolean;
  checklist?: ChecklistRowItem[];
  otherDocuments?: OtherDocumentItem[];
  documentTypes?: DocTypeOption[];
  allVersionsByDocId?: Record<string, VersionInfo[]>;
  canUploadDocs?: boolean;
  canVerifyDocs?: boolean;
  canDeleteDocs?: boolean;
  canReadDocs?: boolean;
  authorisations?: FileAuthorisationItem[];
  clientsList?: AuthorisationClientOption[];
  clientOpenFiles?: AuthorisationFileOption[];
  authDocTypeId?: string;
  warningDays?: number;
  canWriteAuthorisations?: boolean;
  canReadAudit?: boolean;
}

export function FileDetailView({
  file,
  deadlines,
  containers,
  debours = [],
  notes,
  timelineEvents,
  assignees,
  canUpdate,
  canChangeStage,
  canAssign,
  canClose,
  canCancel,
  canSign,
  canPrepareDeclarations = false,
  canSignDeclarations = false,
  badRequiredRule = true,
  badRequiredFrom = '2026-09-21',
  undeclaredMayPrepare = true,
  checklist = [],
  otherDocuments = [],
  documentTypes = [],
  allVersionsByDocId = {},
  canUploadDocs = false,
  canVerifyDocs = false,
  canDeleteDocs = false,
  canReadDocs = false,
  authorisations = [],
  clientsList = [],
  clientOpenFiles = [],
  authDocTypeId,
  warningDays = 15,
  canWriteAuthorisations = false,
  canReadAudit = false,
  firmName,
}: FileDetailViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useTranslations('files.detail');
  const tStages = useTranslations('files.stages');
  const tCommon = useTranslations('common');
  const locale = useLocale() as 'fr' | 'ar';

  const [activeTab, setActiveTab] = React.useState(searchParams.get('tab') || 'overview');
  const [changeStageOpen, setChangeStageOpen] = React.useState(false);
  const [deliveryOrderOpen, setDeliveryOrderOpen] = React.useState(false);
  const [channelOpen, setChannelOpen] = React.useState(false);
  const [whatsappOpen, setWhatsappOpen] = React.useState(false);
  const [calculatorOpen, setCalculatorOpen] = React.useState(false);
  const [alcesExportOpen, setAlcesExportOpen] = React.useState(false);

  // Sync tab with URL
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', tab);
    router.replace(`?${params.toString()}`);
  };

  const isOpen = file.status === 'open';

  // Compute Next Step dynamically
  const step = React.useMemo(() => {
    return nextStep(
      {
        id: file.id,
        status: file.status,
        stage: file.stage,
        arrived_on: file.arrived_on,
        delivery_order_no: file.delivery_order_no,
        delivery_order_received_on: file.delivery_order_received_on,
        declaration_status: file.declaration_status,
        customs_channel: file.customs_channel,
        inspection_on: file.inspection_on,
        duties_settled_on: file.duties_settled_on,
        released_on: file.released_on,
        removed_on: file.removed_on,
        delivered_on: file.delivered_on,
      },
      checklist.map((c) => ({ required: true, status: c.status })),
      { can_sign: canSign }
    );
  }, [file, checklist, canSign]);

  const handleNextStepDialog = (
    dialog: 'change_stage' | 'delivery_order' | 'channel' | 'declaration_lodged' | 'close_file'
  ) => {
    if (dialog === 'change_stage') setChangeStageOpen(true);
    if (dialog === 'delivery_order') setDeliveryOrderOpen(true);
    if (dialog === 'channel') setChannelOpen(true);
    if (dialog === 'declaration_lodged') handleTabChange('declaration');
    if (dialog === 'close_file') handleCloseSubmit();
  };

  // "Set Today" quick shortcut for dates
  const handleSetTodayCustoms = async (
    field: 'inspection_on' | 'duties_settled_on' | 'released_on' | 'removed_on' | 'delivered_on'
  ) => {
    if (!isOpen || !canUpdate) return;
    const today = todayDz();
    await updateFileCustomsAction(file.id, file.updated_at, {
      declarationNotes: file.declaration_notes,
      inspectionOn: field === 'inspection_on' ? today : file.inspection_on,
      dutiesSettledOn: field === 'duties_settled_on' ? today : file.duties_settled_on,
      releasedOn: field === 'released_on' ? today : file.released_on,
      removedOn: field === 'removed_on' ? today : file.removed_on,
      deliveredOn: field === 'delivered_on' ? today : file.delivered_on,
    });
  };

  const handleSetTodayArrival = async () => {
    if (!isOpen || !canUpdate) return;
    const today = todayDz();
    await updateFileShipmentAction(file.id, file.updated_at, {
      billOfLadingNo: file.bill_of_lading_no,
      shippingLine: file.shipping_line,
      vesselName: file.vessel_name,
      loadingPort: file.loading_port,
      dischargePort: file.discharge_port,
      originCountry: file.origin_country,
      incoterm: file.incoterm,
      expectedArrivalOn: file.expected_arrival_on,
      arrivedOn: today,
    });
  };

  const handleChangeStageSubmit = async (toStage: StageKey, note?: string) => {
    return changeStageAction(file.id, { toStage, note });
  };

  const handleDeliveryOrderSubmit = async (number: string, receivedOn: string) => {
    return recordDeliveryOrderAction(file.id, { number, receivedOn });
  };

  const handleChannelSubmit = async (
    channel: Database['public']['Enums']['customs_channel'],
    inspectionOn?: string | null
  ) => {
    return recordChannelResultAction(file.id, { channel, inspectionOn });
  };

  const handleAssignSubmit = async (assigneeId: string) => {
    return assignFilesAction([file.id], assigneeId);
  };

  const handleCloseSubmit = async () => {
    return closeFileAction(file.id);
  };

  const handleCancelSubmit = async (reason: string) => {
    return cancelFileAction(file.id, { reason });
  };

  return (
    <div className="space-y-6">
      {/* Closed or Cancelled Banner */}
      {!isOpen && (
        <Alert
          className={
            file.status === 'cancelled'
              ? 'border-destructive/30 bg-destructive-subtle/50 text-destructive-subtle-foreground'
              : 'border-primary/20 bg-muted text-foreground'
          }
        >
          <AlertCircle className="size-4 shrink-0" />
          <AlertDescription className="text-xs font-medium">
            {file.status === 'closed' && (
              <span>
                {t('closedBanner', {
                  date: file.closed_at ? formatDate(file.closed_at, 'short', locale) : '',
                })}
              </span>
            )}
            {file.status === 'cancelled' && (
              <span>
                {t('cancelledBanner', {
                  reason: file.cancel_reason || tCommon('noReason'),
                })}
              </span>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Print-Only Header */}
      <div className="hidden print:block print-only-header">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold font-mono text-foreground">{file.number}</h1>
            <p className="text-sm text-foreground">{file.client_name}</p>
          </div>
          <div className="text-end text-xs text-muted-foreground">
            <div className="font-semibold">Transit DZ</div>
            <div>{formatDate(todayDz(), 'short', locale)}</div>
          </div>
        </div>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold font-mono tracking-tight text-foreground">
              {file.number}
            </h1>
            <StatusBadge
              variant={
                file.status === 'open'
                  ? 'success'
                  : file.status === 'closed'
                  ? 'neutral'
                  : 'destructive'
              }
            >
              {t(`status.${file.status}`)}
            </StatusBadge>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <Link
              href={`/clients/${file.client_id}`}
              className="font-medium text-foreground hover:underline inline-flex items-center gap-1"
            >
              <span>{file.client_name}</span>
              <ExternalLink className="size-3 opacity-50" />
            </Link>
            {file.client_reference && (
              <span className="font-mono text-xs">
                Ref: {file.client_reference}
              </span>
            )}
            {file.product_family_name && (
              <Badge variant="outline" className="text-xs">
                {file.product_family_name}
              </Badge>
            )}
          </div>

          <p className="text-xs text-foreground/90 max-w-2xl pt-1">
            {file.goods_description}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setCalculatorOpen(true)}
            className="gap-1.5 h-8 border-border"
          >
            <Calculator className="size-4 text-primary" />
            <span className="hidden sm:inline">{t('customsCalculator')}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setWhatsappOpen(true)}
            className="gap-1.5 h-8 text-success hover:text-success hover:bg-success-subtle border-border"
          >
            <MessageSquare className="size-4" />
            <span className="hidden sm:inline">{t('shareWhatsApp')}</span>
          </Button>

          <FileHeaderActions
            fileId={file.id}
            isOpen={isOpen}
            stage={file.stage}
            canUpdate={canUpdate}
            canChangeStage={canChangeStage}
            canAssign={canAssign}
            canClose={canClose}
            canCancel={canCancel}
            canReadAudit={canReadAudit}
            assignees={assignees}
            currentAssigneeId={file.assigned_to}
            onChangeStageClick={() => setChangeStageOpen(true)}
            onShareWhatsAppClick={() => setWhatsappOpen(true)}
            onCalculatorClick={() => setCalculatorOpen(true)}
            onExportCustomsClick={() => setAlcesExportOpen(true)}
            onAssignSubmit={handleAssignSubmit}
            onCloseSubmit={handleCloseSubmit}
            onCancelSubmit={handleCancelSubmit}
          />
        </div>
      </div>

      {/* Stage Rail */}
      <div className="bg-card border rounded-lg p-3 shadow-2xs">
        <StageRail
          currentStage={file.stage}
          channel={file.customs_channel}
          canChangeStage={isOpen && canChangeStage}
          onStageClick={() => setChangeStageOpen(true)}
        />
      </div>

      {/* Main Grid: Content (8 cols on 1280px+) + Side Column (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Main Content Area (8 cols) */}
        <div className="xl:col-span-8 space-y-6">
          <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
            <TabsList className="w-full justify-start overflow-x-auto">
              <TabsTrigger value="overview">{t('tabs.overview')}</TabsTrigger>
              <TabsTrigger value="debours">
                {t('tabs.debours')} {debours.length > 0 ? `(${debours.length})` : ''}
              </TabsTrigger>
              <TabsTrigger value="documents">{t('tabs.documents')}</TabsTrigger>
              <TabsTrigger value="authorisations">{t('tabs.authorisations')}</TabsTrigger>
              <TabsTrigger value="declaration">{t('tabs.declaration')}</TabsTrigger>
              <TabsTrigger value="timeline">{t('tabs.timeline')} ({timelineEvents.length})</TabsTrigger>
            </TabsList>

            {/* TAB 1: OVERVIEW */}
            <TabsContent value="overview" className="space-y-6">
              {/* Shipment Card */}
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
                  <div>
                    <span className="text-muted-foreground block">{t('shipment.blNumber')}</span>
                    <span className="font-mono font-medium text-foreground">{file.bill_of_lading_no || '—'}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">{t('shipment.shippingLine')}</span>
                    <span className="font-medium text-foreground">{file.shipping_line || '—'}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">{t('shipment.vesselName')}</span>
                    <span className="font-medium text-foreground">{file.vessel_name || '—'}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">{t('shipment.ports')}</span>
                    <span className="font-medium text-foreground">
                      {file.loading_port || '—'} → {file.discharge_port || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">{t('shipment.originIncoterm')}</span>
                    <span className="font-medium text-foreground">
                      {file.origin_country || '—'} {file.incoterm ? `(${file.incoterm})` : ''}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">{t('shipment.expectedArrival')}</span>
                    <span className="font-mono text-foreground">
                      {file.expected_arrival_on ? formatDate(file.expected_arrival_on, 'short', locale) : '—'}
                    </span>
                  </div>
                  <div className="sm:col-span-2 md:col-span-3 pt-2 border-t flex items-center justify-between">
                    <div>
                      <span className="text-muted-foreground me-2">{t('shipment.arrivedOn')}:</span>
                      <span className="font-mono font-semibold text-foreground">
                        {file.arrived_on ? formatDate(file.arrived_on, 'short', locale) : tCommon('none')}
                      </span>
                    </div>
                    {!file.arrived_on && isOpen && canUpdate && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleSetTodayArrival}
                        className="text-xs h-7"
                      >
                        {t('setToday')}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Bank & Invoice Card */}
              <Card>
                <CardHeader className="pb-3 flex flex-row items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Landmark className="size-4 text-primary" />
                    <CardTitle className="text-sm font-semibold">{t('bank.title')}</CardTitle>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setCalculatorOpen(true)}
                      className="h-7 text-xs flex items-center gap-1.5"
                    >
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
                  <div>
                    <span className="text-muted-foreground block">{t('bank.domiciliationRef')}</span>
                    <span className="font-mono font-medium text-foreground">{file.domiciliation_ref || '—'}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">{t('bank.bank')}</span>
                    <span className="font-medium text-foreground">{file.domiciliation_bank || '—'}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">{t('bank.invoiceNo')}</span>
                    <span className="font-mono font-medium text-foreground">{file.invoice_no || '—'}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">{t('bank.invoiceAmount')}</span>
                    <span className="font-mono font-semibold text-foreground">
                      {file.invoice_amount ? `${formatMoney(file.invoice_amount, locale)} ${file.invoice_currency || 'DZD'}` : '—'}
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Delivery Order Card */}
              <Card>
                <CardHeader className="pb-3 flex flex-row items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileCheck2 className="size-4 text-primary" />
                    <CardTitle className="text-sm font-semibold">{t('deliveryOrder.title')}</CardTitle>
                  </div>
                  {isOpen && canUpdate && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setDeliveryOrderOpen(true)}
                      className="h-7 text-xs"
                    >
                      {file.delivery_order_no ? tCommon('edit') : t('deliveryOrder.recordButton')}
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="text-xs">
                  {file.delivery_order_no ? (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-muted-foreground block">{t('deliveryOrder.number')}</span>
                        <span className="font-mono font-bold text-foreground text-sm">
                          {file.delivery_order_no}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block">{t('deliveryOrder.receivedOn')}</span>
                        <span className="font-mono text-foreground">
                          {file.delivery_order_received_on
                            ? formatDate(file.delivery_order_received_on, 'short', locale)
                            : '—'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-muted-foreground italic">
                      {t('deliveryOrder.notRecordedNotice')}
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Customs & Release Card */}
              <Card>
                <CardHeader className="pb-3 flex flex-row items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="size-4 text-primary" />
                    <CardTitle className="text-sm font-semibold">{t('customs.title')}</CardTitle>
                  </div>
                  {isOpen && canChangeStage && file.declaration_status === 'lodged' && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setChannelOpen(true)}
                      className="h-7 text-xs"
                    >
                      {file.customs_channel ? t('customs.changeChannel') : t('customs.recordChannel')}
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="space-y-4 text-xs">
                  {/* Channel status block */}
                  <div className="p-3 bg-muted/40 rounded-lg border flex items-center justify-between">
                    <div>
                      <span className="text-muted-foreground block">{t('customs.channelLabel')}</span>
                      {file.customs_channel ? (
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span
                            className={`size-2.5 rounded-full ${
                              file.customs_channel === 'green'
                                ? 'bg-success'
                                : file.customs_channel === 'orange'
                                ? 'bg-warning'
                                : 'bg-destructive'
                            }`}
                          />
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

                  {/* Operational Dates Table with Set Today Shortcuts */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {[
                      { field: 'inspection_on' as const, label: t('customs.inspectionDate'), value: file.inspection_on },
                      { field: 'duties_settled_on' as const, label: t('customs.dutiesDate'), value: file.duties_settled_on },
                      { field: 'released_on' as const, label: t('customs.releasedDate'), value: file.released_on },
                      { field: 'removed_on' as const, label: t('customs.removedDate'), value: file.removed_on },
                      { field: 'delivered_on' as const, label: t('customs.deliveredDate'), value: file.delivered_on },
                    ].map(({ field, label, value }) => (
                      <div
                        key={field}
                        className="flex items-center justify-between p-2 rounded bg-muted/20 border"
                      >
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
                            onClick={() => handleSetTodayCustoms(field)}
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

              {/* Containers Card */}
              <Card>
                <CardContent className="p-4">
                  <ContainersManager
                    fileId={file.id}
                    containers={containers}
                    canWrite={canUpdate}
                    isOpen={isOpen}
                    arrivedOn={file.arrived_on || file.expected_arrival_on}
                    shippingLine={file.shipping_line}
                    onAdd={(data) => addContainerAction(file.id, data)}
                    onUpdate={(cid, data) => updateContainerAction(cid, data)}
                    onDelete={(cid) => deleteContainerAction(cid)}
                  />
                </CardContent>
              </Card>

              {/* Notes Card */}
              <Card>
                <CardContent className="p-4">
                  <NotesThread
                    notes={notes}
                    canWrite={canUpdate}
                    isOpen={isOpen}
                    onAddNote={(body) => addNoteAction(file.id, { body })}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB: DEBOURS */}
            <TabsContent value="debours">
              <DeboursManager
                fileId={file.id}
                fileNumber={file.number}
                clientName={file.client_name}
                goodsDescription={file.goods_description}
                firmName={firmName}
                debours={debours}
                canWrite={isOpen && canUpdate}
                isOpen={isOpen}
                onAdd={(data) => addDeboursAction(file.id, data)}
                onUpdate={(id, data) => updateDeboursAction(id, data)}
                onDelete={(id) => deleteDeboursAction(id)}
              />
            </TabsContent>

            {/* TAB 2: DOCUMENTS */}
            <TabsContent value="documents">
              <DocumentList
                scope="file"
                firmId={file.firm_id}
                clientId={file.client_id}
                fileId={file.id}
                fileStatus={file.status}
                checklist={checklist}
                otherDocuments={otherDocuments}
                documentTypes={documentTypes}
                allVersionsByDocId={allVersionsByDocId}
                canUpload={canUploadDocs}
                canVerify={canVerifyDocs}
                canDelete={canDeleteDocs}
                canRead={canReadDocs}
                contextPath={`/files/${file.id}`}
              />
            </TabsContent>

            {/* TAB 3: AUTHORISATIONS */}
            <TabsContent value="authorisations">
              <FileAuthorisationsList
                firmId={file.firm_id}
                clientId={file.client_id}
                fileId={file.id}
                fileStatus={file.status}
                authorisations={authorisations || []}
                clients={clientsList || []}
                files={clientOpenFiles || []}
                documentTypeId={authDocTypeId}
                warningDays={warningDays || 15}
                canWrite={canWriteAuthorisations ?? false}
              />
            </TabsContent>

            {/* TAB 4: DECLARATION */}
            <TabsContent value="declaration">
              <DeclarationTab
                file={file}
                checklist={checklist}
                canSign={canSign}
                canPrepareDeclarations={canPrepareDeclarations}
                canSignDeclarations={canSignDeclarations}
                canUpdate={canUpdate}
                canChangeStage={canChangeStage}
                badRequiredRule={badRequiredRule}
                badRequiredFrom={badRequiredFrom}
                undeclaredMayPrepare={undeclaredMayPrepare}
                onNavigateTab={(tab) => handleTabChange(tab)}
                onOpenDeliveryOrder={() => setDeliveryOrderOpen(true)}
                onOpenChannelDialog={() => setChannelOpen(true)}
                onOpenAlcesExport={() => setAlcesExportOpen(true)}
              />
            </TabsContent>

            {/* TAB 5: TIMELINE */}
            <TabsContent value="timeline">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-semibold">{t('tabs.timeline')}</CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  <TimelineFeed events={timelineEvents} />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Side Column (4 cols on 1280px+) */}
        <div className="xl:col-span-4 space-y-6">
          {/* Next Step Card */}
          <NextStepCard
            step={step}
            onNavigateTab={(tab) => handleTabChange(tab)}
            onOpenDialog={handleNextStepDialog}
          />

          {/* Summary Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                {t('summary.title')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t('summary.client')}:</span>
                <Link
                  href={`/clients/${file.client_id}`}
                  className="font-medium text-foreground hover:underline truncate max-w-[150px]"
                >
                  {file.client_name}
                </Link>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t('summary.assignee')}:</span>
                <span className="font-medium text-foreground flex items-center gap-1.5">
                  <User className="size-3 text-muted-foreground" />
                  <span>{file.assignee_name || tCommon('unassigned')}</span>
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t('summary.creator')}:</span>
                <span className="text-foreground">
                  {file.creator_name || tCommon('system')}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t('summary.createdOn')}:</span>
                <span className="font-mono text-foreground">
                  {formatDate(file.created_at, 'short', locale)}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t">
                <span className="text-muted-foreground">{t('summary.stage')}:</span>
                <Badge variant="outline" className="text-xs">
                  {tStages(file.stage as Parameters<typeof tStages>[0])}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Deadlines Card */}
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Clock className="size-3.5 text-primary" />
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                  {t('deadlines.title')} ({deadlines.length})
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {deadlines.length === 0 ? (
                <p className="text-xs text-muted-foreground italic">
                  {t('deadlines.noActiveDeadlines')}
                </p>
              ) : (
                deadlines.map((dl) => (
                  <div
                    key={`${dl.kind}-${dl.due_on}`}
                    className="flex items-center justify-between p-2 rounded bg-muted/30 border text-xs"
                  >
                    <span className="text-foreground font-medium truncate me-2">
                      {t(`deadlineKinds.${dl.kind}`)}
                    </span>
                    <DeadlineChip
                      kind={dl.kind}
                      dueOn={dl.due_on}
                      daysLeft={dl.days_left}
                      severity={dl.severity}
                    />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Dialogs */}
      <ChangeStageDialog
        open={changeStageOpen}
        onOpenChange={setChangeStageOpen}
        currentStage={file.stage}
        declarationStatus={file.declaration_status}
        onSubmit={handleChangeStageSubmit}
      />

      <DeliveryOrderDialog
        open={deliveryOrderOpen}
        onOpenChange={setDeliveryOrderOpen}
        fileId={file.id}
        initialNumber={file.delivery_order_no}
        initialDate={file.delivery_order_received_on}
        onSubmit={handleDeliveryOrderSubmit}
      />

      <ChannelDialog
        open={channelOpen}
        onOpenChange={setChannelOpen}
        initialChannel={file.customs_channel}
        initialInspectionDate={file.inspection_on}
        onSubmit={handleChannelSubmit}
      />

      <WhatsAppShareDialog
        open={whatsappOpen}
        onOpenChange={setWhatsappOpen}
        file={file}
        containers={containers}
        firmName={firmName}
        clientPhone={file.client_phone}
      />

      <DutyCalculatorDialog
        open={calculatorOpen}
        onOpenChange={setCalculatorOpen}
        initialInvoiceAmount={file.invoice_amount}
        initialCurrency={file.invoice_currency}
        fileNumber={file.number}
        clientName={file.client_name}
        goodsDescription={file.goods_description}
        firmName={firmName}
      />

      <AlcesExportDialog
        open={alcesExportOpen}
        onOpenChange={setAlcesExportOpen}
        file={file}
        containers={containers}
        firmName={firmName}
      />
    </div>
  );
}
