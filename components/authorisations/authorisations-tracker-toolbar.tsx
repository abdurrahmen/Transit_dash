'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Clock, FileCheck, Search } from 'lucide-react';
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
import type { AuthorisationClientOption } from './authorisation-sheet-types';

interface AuthorisationsTrackerToolbarProps {
  activeTab: 'todo' | 'expiring' | 'all';
  todoCount: number;
  expiringCount: number;
  allCount: number;
  searchQuery: string;
  onSearchQueryChange: (val: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  clientFilter: string;
  onClientFilterChange: (val: string) => void;
  statusFilter: string;
  onStatusFilterChange: (val: string) => void;
  clients: AuthorisationClientOption[];
}

export function AuthorisationsTrackerToolbar({
  activeTab,
  todoCount,
  expiringCount,
  allCount,
  searchQuery,
  onSearchQueryChange,
  onSearchSubmit,
  clientFilter,
  onClientFilterChange,
  statusFilter,
  onStatusFilterChange,
  clients,
}: AuthorisationsTrackerToolbarProps) {
  const t = useTranslations('authorisations');

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b">
      <TabsList className="bg-muted/60 p-1">
        <TabsTrigger value="todo" className="gap-2 text-xs">
          <FileCheck className="size-3.5" />
          <span>{t('tabs.todo')}</span>
          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 min-w-4">
            {todoCount}
          </Badge>
        </TabsTrigger>
        <TabsTrigger value="expiring" className="gap-2 text-xs">
          <Clock className="size-3.5" />
          <span>{t('tabs.expiring')}</span>
          <Badge
            variant={expiringCount > 0 ? 'destructive' : 'secondary'}
            className="text-[10px] px-1.5 py-0 h-4 min-w-4"
          >
            {expiringCount}
          </Badge>
        </TabsTrigger>
        <TabsTrigger value="all" className="gap-2 text-xs">
          <span>{t('tabs.all')}</span>
          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 min-w-4">
            {allCount}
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

        {activeTab === 'all' && (
          <Select value={statusFilter} onValueChange={onStatusFilterChange}>
            <SelectTrigger className="h-8 text-xs w-36">
              <SelectValue placeholder={t('filterStatus')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('allStatuses')}</SelectItem>
              <SelectItem value="to_request">{t('status.to_request')}</SelectItem>
              <SelectItem value="requested">{t('status.requested')}</SelectItem>
              <SelectItem value="obtained">{t('status.obtained')}</SelectItem>
              <SelectItem value="refused">{t('status.refused')}</SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>
    </div>
  );
}
