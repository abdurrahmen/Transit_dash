'use client';

import * as React from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Search, Filter, UserCheck, X, Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { exportFilesCsvAction } from '@/app/(app)/files/actions/export';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ALL_STAGES } from './stage-rail';
import type { AssigneeOption } from './file-header-actions';
import type { ClientOption } from '@/components/ui/client-combobox';

interface FileListToolbarProps {
  currentView: string;
  assignees: AssigneeOption[];
  clients: ClientOption[];
  canAssign: boolean;
  canExport?: boolean;
  selectedCount?: number;
  onOpenBulkAssign?: () => void;
}

export function FileListToolbar({
  currentView,
  assignees,
  clients,
  canAssign,
  canExport,
  selectedCount = 0,
  onOpenBulkAssign,
}: FileListToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations('files.list');
  const tStages = useTranslations('files.stages');
  const tCommon = useTranslations('common');

  const queryParam = searchParams.get('q') || '';
  const [search, setSearch] = React.useState(queryParam);
  const [prevQuery, setPrevQuery] = React.useState(queryParam);

  if (prevQuery !== queryParam) {
    setPrevQuery(queryParam);
    setSearch(queryParam);
  }

  const [showFilters, setShowFilters] = React.useState(false);
  const [exporting, setExporting] = React.useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      const filters = {
        view: currentView,
        q: searchParams.get('q') || undefined,
        stage: searchParams.get('stage') || undefined,
        assignee: searchParams.get('assignee') || undefined,
        client: searchParams.get('client') || undefined,
        channel: searchParams.get('channel') || undefined,
        deadline: searchParams.get('deadline') || undefined,
      };

      const res = await exportFilesCsvAction(filters);
      if (!res.ok) {
        toast.error(res.error || t('exportError'));
        return;
      }

      const { csv, filename, exported, total, truncated } = res.data;

      if (truncated) {
        toast.warning(t('exportTruncated', { exported, total }));
      } else {
        toast.success(t('exportSuccess'));
      }

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      toast.error(t('exportUnexpectedError'));
    } finally {
      setExporting(false);
    }
  };

  const updateParam = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== 'all') {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete('page'); // Reset to page 1 on filter change
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam('q', search.trim() || null);
  };

  const handleViewChange = (newView: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('view', newView);
    params.delete('page');
    router.push(`${pathname}?${params.toString()}`);
  };

  const activeStage = searchParams.get('stage') || 'all';
  const activeAssignee = searchParams.get('assignee') || 'all';
  const activeClient = searchParams.get('client') || 'all';
  const activeChannel = searchParams.get('channel') || 'all';
  const activeDeadline = searchParams.get('deadline') || 'all';

  const hasExtraFilters =
    activeStage !== 'all' ||
    activeAssignee !== 'all' ||
    activeClient !== 'all' ||
    activeChannel !== 'all' ||
    activeDeadline !== 'all';

  const clearFilters = () => {
    const params = new URLSearchParams();
    params.set('view', currentView);
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <div className="space-y-4">
      {/* Quick Views Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-2">
        <Tabs value={currentView} onValueChange={handleViewChange}>
          <TabsList>
            <TabsTrigger value="open">{t('views.open')}</TabsTrigger>
            <TabsTrigger value="mine">{t('views.mine')}</TabsTrigger>
            <TabsTrigger value="attention">{t('views.attention')}</TabsTrigger>
            <TabsTrigger value="closed">{t('views.closed')}</TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Bulk Action Bar (when rows selected) */}
        {selectedCount > 0 && canAssign && (
          <div className="flex items-center gap-2 bg-primary-subtle/50 px-3 py-1.5 rounded-md border border-primary/20 text-xs">
            <span className="font-semibold text-primary">
              {t('selectedCount', { count: selectedCount })}
            </span>
            <Button
              type="button"
              size="sm"
              onClick={onOpenBulkAssign}
              className="h-7 text-xs gap-1"
            >
              <UserCheck className="size-3.5" />
              <span>{t('bulkAssignButton')}</span>
            </Button>
          </div>
        )}
      </div>

      {/* Search and Filters Toggle */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="ps-9 text-sm h-9"
          />
        </form>

        <Button
          type="button"
          variant={showFilters || hasExtraFilters ? 'secondary' : 'outline'}
          size="sm"
          onClick={() => setShowFilters(!showFilters)}
          className="gap-1.5 h-9 text-xs"
        >
          <Filter className="size-3.5" />
          <span>{t('filterButton')}</span>
          {hasExtraFilters && (
            <span className="size-2 rounded-full bg-primary" />
          )}
        </Button>

        {canExport && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={exporting}
            onClick={handleExport}
            className="gap-1.5 h-9 text-xs"
          >
            {exporting ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Download className="size-3.5" />
            )}
            <span>{t('export')}</span>
          </Button>
        )}

        {hasExtraFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="text-xs h-9 text-muted-foreground hover:text-foreground gap-1"
          >
            <X className="size-3.5" />
            <span>{tCommon('reset')}</span>
          </Button>
        )}
      </div>

      {/* Expanded Filter Panel */}
      {showFilters && (
        <div className="p-3.5 bg-muted/40 rounded-lg border grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
          {/* Stage Filter */}
          <div className="space-y-1">
            <label className="font-medium text-muted-foreground">{t('filterStage')}</label>
            <Select value={activeStage} onValueChange={(val) => updateParam('stage', val)}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder={t('allStages')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('allStages')}</SelectItem>
                {ALL_STAGES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {tStages(s as Parameters<typeof tStages>[0])}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Client Filter */}
          <div className="space-y-1">
            <label className="font-medium text-muted-foreground">{t('filterClient')}</label>
            <Select value={activeClient} onValueChange={(val) => updateParam('client', val)}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder={t('allClients')} />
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
          </div>

          {/* Assignee Filter */}
          <div className="space-y-1">
            <label className="font-medium text-muted-foreground">{t('filterAssignee')}</label>
            <Select value={activeAssignee} onValueChange={(val) => updateParam('assignee', val)}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder={t('allAssignees')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('allAssignees')}</SelectItem>
                <SelectItem value="me">{t('assigneeMe')}</SelectItem>
                <SelectItem value="none">{t('unassigned')}</SelectItem>
                {assignees.map((a) => (
                  <SelectItem key={a.userId} value={a.userId}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Channel Filter */}
          <div className="space-y-1">
            <label className="font-medium text-muted-foreground">{t('filterChannel')}</label>
            <Select value={activeChannel} onValueChange={(val) => updateParam('channel', val)}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder={t('allChannels')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('allChannels')}</SelectItem>
                <SelectItem value="green">{t('channelGreen')}</SelectItem>
                <SelectItem value="orange">{t('channelOrange')}</SelectItem>
                <SelectItem value="red">{t('channelRed')}</SelectItem>
                <SelectItem value="none">{t('channelNone')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Deadline Filter */}
          <div className="space-y-1">
            <label className="font-medium text-muted-foreground">{t('filterDeadline')}</label>
            <Select value={activeDeadline} onValueChange={(val) => updateParam('deadline', val)}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder={t('allDeadlines')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('allDeadlines')}</SelectItem>
                <SelectItem value="overdue">{t('deadlineOverdue')}</SelectItem>
                <SelectItem value="soon">{t('deadlineSoon')}</SelectItem>
                <SelectItem value="none">{t('deadlineNone')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}
    </div>
  );
}
