'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ContainersManager } from './containers-manager';
import { NotesThread } from './notes-thread';
import { TimelineFeed } from './timeline-feed';
import { DeclarationTab } from './declaration-tab';
import { DeboursManager } from './debours-manager';
import { FileOverviewCards } from './file-overview-cards';
import { DocumentList } from '@/components/documents/document-list';
import { FileAuthorisationsList } from '@/components/authorisations/file-authorisations-list';
import type { Locale } from '@/lib/i18n/locale';
import type { FileDetailViewProps } from './file-detail-types';
import {
  addContainerAction,
  updateContainerAction,
  deleteContainerAction,
} from '@/app/(app)/files/actions/containers';
import {
  addDeboursAction,
  updateDeboursAction,
  deleteDeboursAction,
} from '@/app/(app)/files/actions/debours';
import { addNoteAction } from '@/app/(app)/files/actions/notes';

type CustomsDateField =
  | 'inspection_on'
  | 'duties_settled_on'
  | 'released_on'
  | 'removed_on'
  | 'delivered_on';

interface FileDetailTabsProps {
  props: FileDetailViewProps;
  activeTab: string;
  isOpen: boolean;
  locale: Locale;
  onTabChange: (tab: string) => void;
  onSetTodayArrival: () => Promise<void>;
  onSetTodayCustoms: (field: CustomsDateField) => Promise<void>;
  onOpenCalculator: () => void;
  onOpenDeliveryOrder: () => void;
  onOpenChannel: () => void;
  onOpenAlcesExport: () => void;
}

export function FileDetailTabs({
  props,
  activeTab,
  isOpen,
  locale,
  onTabChange,
  onSetTodayArrival,
  onSetTodayCustoms,
  onOpenCalculator,
  onOpenDeliveryOrder,
  onOpenChannel,
  onOpenAlcesExport,
}: FileDetailTabsProps) {
  const t = useTranslations('files.detail');
  const {
    file,
    containers,
    debours = [],
    notes,
    timelineEvents,
    canUpdate,
    canChangeStage,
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
    firmName,
  } = props;

  return (
    <Tabs value={activeTab} onValueChange={onTabChange} className="space-y-6">
      <TabsList className="w-full justify-start overflow-x-auto">
        <TabsTrigger value="overview">{t('tabs.overview')}</TabsTrigger>
        <TabsTrigger value="debours">
          {t('tabs.debours')} {debours.length > 0 ? `(${debours.length})` : ''}
        </TabsTrigger>
        <TabsTrigger value="documents">{t('tabs.documents')}</TabsTrigger>
        <TabsTrigger value="authorisations">{t('tabs.authorisations')}</TabsTrigger>
        <TabsTrigger value="declaration">{t('tabs.declaration')}</TabsTrigger>
        <TabsTrigger value="timeline">
          {t('tabs.timeline')} ({timelineEvents.length})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="space-y-6">
        <FileOverviewCards
          file={file}
          isOpen={isOpen}
          locale={locale}
          canUpdate={canUpdate}
          canChangeStage={canChangeStage}
          onSetTodayArrival={onSetTodayArrival}
          onSetTodayCustoms={onSetTodayCustoms}
          onOpenCalculator={onOpenCalculator}
          onOpenDeliveryOrder={onOpenDeliveryOrder}
          onOpenChannel={onOpenChannel}
        />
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

      <TabsContent value="authorisations">
        <FileAuthorisationsList
          firmId={file.firm_id}
          clientId={file.client_id}
          fileId={file.id}
          fileStatus={file.status}
          authorisations={authorisations}
          clients={clientsList}
          files={clientOpenFiles}
          documentTypeId={authDocTypeId}
          warningDays={warningDays}
          canWrite={canWriteAuthorisations}
        />
      </TabsContent>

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
          onNavigateTab={onTabChange}
          onOpenDeliveryOrder={onOpenDeliveryOrder}
          onOpenChannelDialog={onOpenChannel}
          onOpenAlcesExport={onOpenAlcesExport}
        />
      </TabsContent>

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
  );
}
