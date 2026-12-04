'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { AlertCircle, FileCheck, Search, XCircle } from 'lucide-react';
import { TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { FilterOption } from './documents-queue-types';

interface DocumentsQueueToolbarProps {
  activeTab: 'to_verify' | 'rejected' | 'missing';
  toVerifyCount: number;
  rejectedCount: number;
  missingCount: number;
  searchQuery: string;
  onSearchQueryChange: (val: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  clientFilter: string;
  onClientFilterChange: (val: string) => void;
  typeFilter: string;
  onTypeFilterChange: (val: string) => void;
  assigneeFilter: string;
  onAssigneeFilterChange: (val: string) => void;
  clients: FilterOption[];
  documentTypes: FilterOption[];
  assignees: FilterOption[];
}

export function DocumentsQueueToolbar({
  activeTab,
  toVerifyCount,
  rejectedCount,
  missingCount,
  searchQuery,
  onSearchQueryChange,
  onSearchSubmit,
  clientFilter,
  onClientFilterChange,
  typeFilter,
  onTypeFilterChange,
  assigneeFilter,
  onAssigneeFilterChange,
  clients,
  documentTypes,
  assignees,
}: DocumentsQueueToolbarProps) {
  const t = useTranslations('documents.queue');

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b">
      <TabsList className="bg-muted/60 p-1">
        <TabsTrigger value="to_verify" className="gap-2 text-xs">
          <FileCheck className="size-3.5" />
          <span>{t('tabs.toVerify')}</span>
          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 min-w-4">
            {toVerifyCount}
          </Badge>
        </TabsTrigger>
        <TabsTrigger value="rejected" className="gap-2 text-xs">
          <XCircle className="size-3.5" />
          <span>{t('tabs.rejected')}</span>
          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 min-w-4">
            {rejectedCount}
          </Badge>
        </TabsTrigger>
        <TabsTrigger value="missing" className="gap-2 text-xs">
          <AlertCircle className="size-3.5" />
          <span>{t('tabs.missing')}</span>
          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 min-w-4">
            {missingCount}
          </Badge>
        </TabsTrigger>
      </TabsList>

      <div className="flex items-center gap-2 flex-wrap">
        <form onSubmit={onSearchSubmit} className="relative">
          <Search className="absolute start-2.5 top-2.5 size-3.5 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="h-8 ps-8 text-xs w-44 sm:w-56"
          />
        </form>

        <Select value={clientFilter} onValueChange={onClientFilterChange}>
          <SelectTrigger className="h-8 text-xs w-36">
            <SelectValue placeholder={t('filterClient')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('allClients')}</SelectItem>
            {clients.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={typeFilter} onValueChange={onTypeFilterChange}>
          <SelectTrigger className="h-8 text-xs w-36">
            <SelectValue placeholder={t('filterType')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('allTypes')}</SelectItem>
            {documentTypes.map((dt) => (
              <SelectItem key={dt.id} value={dt.id}>
                {dt.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {activeTab === 'missing' && assignees.length > 0 && (
          <Select value={assigneeFilter} onValueChange={onAssigneeFilterChange}>
            <SelectTrigger className="h-8 text-xs w-36">
              <SelectValue placeholder={t('filterAssignee')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('allAssignees')}</SelectItem>
              {assignees.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
    </div>
  );
}
