'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  ChevronDown,
  ChevronRight,
  Filter,
  X,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/format/dates';

export interface AuditLogRow {
  id: number;
  firm_id: string;
  actor_id: string | null;
  actor_name: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  file_id: string | null;
  file_number: string | null;
  client_name: string | null;
  changes: Record<string, { old?: unknown; new?: unknown }>;
  created_at: string;
}

export interface TeamMemberOption {
  id: string;
  name: string;
}

interface AuditLogTableProps {
  rows: AuditLogRow[];
  totalCount: number;
  currentPage: number;
  pageSize: number;
  members: TeamMemberOption[];
  locale: 'fr' | 'ar';
}

const ENTITY_TYPES = [
  'shipping_files',
  'clients',
  'documents',
  'document_versions',
  'document_types',
  'product_families',
  'document_templates',
  'checklist_items',
  'authorisations',
  'business_rules',
  'memberships',
  'member_roles',
  'delegates',
];

export function AuditLogTable({
  rows,
  totalCount,
  currentPage,
  pageSize,
  members,
  locale,
}: AuditLogTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations('audit');
  const tCommon = useTranslations('common');

  const [expandedRows, setExpandedRows] = React.useState<Record<number, boolean>>({});
  const [showFilters, setShowFilters] = React.useState(false);
  const [expandedFields, setExpandedFields] = React.useState<Record<string, boolean>>({});

  const toggleRow = (id: number) => {
    setExpandedRows((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleField = (key: string) => {
    setExpandedFields((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const updateFilter = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== 'all') {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete('page');
    router.push(`${pathname}?${params.toString()}`);
  };

  const clearFilters = () => {
    router.push(pathname);
  };

  const activeActor = searchParams.get('actor') || 'all';
  const activeEntity = searchParams.get('entity') || 'all';
  const activeFrom = searchParams.get('from') || '';
  const activeTo = searchParams.get('to') || '';
  const activeFile = searchParams.get('file') || '';

  const hasFilters = Boolean(
    activeActor !== 'all' || activeEntity !== 'all' || activeFrom || activeTo || activeFile
  );

  const totalPages = Math.ceil(totalCount / pageSize);

  // Format translated action string
  const formatAction = (action: string, entityType: string) => {
    if (action === 'documents.download') {
      return t('actions.documents.download');
    }
    const parts = action.split('.');
    const op = parts[parts.length - 1]; // insert, update, delete
    const specificKey = `actions.${entityType}.${op}`;
    if (t.has(specificKey as Parameters<typeof t.has>[0])) {
      return (t as unknown as (k: string) => string)(specificKey);
    }
    const genericKey = `genericOps.${op}`;
    if (t.has(genericKey as Parameters<typeof t.has>[0])) {
      return (t as unknown as (k: string) => string)(genericKey);
    }
    return action;
  };

  // Format column diff label
  const formatColumnLabel = (entityType: string, col: string) => {
    const specificKey = `columns.${entityType}.${col}`;
    if (t.has(specificKey as Parameters<typeof t.has>[0])) {
      return (t as unknown as (k: string) => string)(specificKey);
    }
    const commonKey = `columns.common.${col}`;
    if (t.has(commonKey as Parameters<typeof t.has>[0])) {
      return (t as unknown as (k: string) => string)(commonKey);
    }
    return col.replace(/_/g, ' ');
  };

  return (
    <div className="space-y-4">
      {/* Filters Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            variant={showFilters || hasFilters ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className="text-xs h-9 gap-1.5"
          >
            <Filter className="size-3.5" />
            <span>{t('filters.button')}</span>
            {hasFilters && <span className="size-2 rounded-full bg-primary" />}
          </Button>

          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-xs h-9 gap-1 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
              <span>{tCommon('reset')}</span>
            </Button>
          )}
        </div>

        {activeFile && (
          <div className="flex items-center gap-1.5 text-xs bg-muted px-2.5 py-1 rounded border">
            <span className="text-muted-foreground">{t('filters.fileFilter')}:</span>
            <span className="font-mono font-semibold">{rows[0]?.file_number || activeFile}</span>
            <button
              type="button"
              onClick={() => updateFilter('file', null)}
              className="ms-1 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3" />
            </button>
          </div>
        )}
      </div>

      {/* Filter panel */}
      {showFilters && (
        <div className="p-4 bg-muted/40 rounded-lg border grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          {/* Actor Filter */}
          <div className="space-y-1">
            <label className="font-medium text-muted-foreground">{t('filters.person')}</label>
            <Select value={activeActor} onValueChange={(v) => updateFilter('actor', v)}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder={t('filters.allPersons')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('filters.allPersons')}</SelectItem>
                {members.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Entity Type Filter */}
          <div className="space-y-1">
            <label className="font-medium text-muted-foreground">{t('filters.entityType')}</label>
            <Select value={activeEntity} onValueChange={(v) => updateFilter('entity', v)}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder={t('filters.allEntities')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('filters.allEntities')}</SelectItem>
                {ENTITY_TYPES.map((e) => {
                  const key = `entities.${e}`;
                  const label = t.has(key as Parameters<typeof t.has>[0])
                    ? (t as unknown as (k: string) => string)(key)
                    : e.replace(/_/g, ' ');
                  return (
                    <SelectItem key={e} value={e}>
                      {label}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {/* From Date */}
          <div className="space-y-1">
            <label className="font-medium text-muted-foreground">{t('filters.from')}</label>
            <Input
              type="date"
              value={activeFrom}
              onChange={(e) => updateFilter('from', e.target.value || null)}
              className="h-8 text-xs"
            />
          </div>

          {/* To Date */}
          <div className="space-y-1">
            <label className="font-medium text-muted-foreground">{t('filters.to')}</label>
            <Input
              type="date"
              value={activeTo}
              onChange={(e) => updateFilter('to', e.target.value || null)}
              className="h-8 text-xs"
            />
          </div>
        </div>
      )}

      {/* Main Table */}
      <div className="bg-card border rounded-lg shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-muted/50 border-b border-border/80 font-medium text-muted-foreground">
              <tr>
                <th className="w-8 px-3 py-2.5 text-center"></th>
                <th className="px-3 py-2.5 text-start">{t('headers.when')}</th>
                <th className="px-3 py-2.5 text-start">{t('headers.who')}</th>
                <th className="px-3 py-2.5 text-start">{t('headers.action')}</th>
                <th className="px-3 py-2.5 text-start">{t('headers.record')}</th>
                <th className="px-3 py-2.5 text-start">{t('headers.summary')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted-foreground">
                    {t('empty')}
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const isExpanded = Boolean(expandedRows[row.id]);
                  const changesKeys = Object.keys(row.changes || {}).filter(
                    (k) => !['updated_at', 'created_at', 'search_text'].includes(k)
                  );
                  const hasDiff = changesKeys.length > 0;

                  return (
                    <React.Fragment key={row.id}>
                      <tr
                        onClick={() => hasDiff && toggleRow(row.id)}
                        className={`transition-colors hover:bg-muted/40 ${
                          hasDiff ? 'cursor-pointer' : ''
                        } ${isExpanded ? 'bg-muted/20' : ''}`}
                      >
                        {/* Expand toggle */}
                        <td className="px-3 py-2.5 text-center">
                          {hasDiff ? (
                            isExpanded ? (
                              <ChevronDown className="size-3.5 text-muted-foreground" />
                            ) : (
                              <ChevronRight className="size-3.5 text-muted-foreground rtl:-scale-x-100" />
                            )
                          ) : null}
                        </td>

                        {/* When */}
                        <td className="px-3 py-2.5 whitespace-nowrap font-mono text-muted-foreground">
                          {formatDateTime(row.created_at, locale)}
                        </td>

                        {/* Who */}
                        <td className="px-3 py-2.5 font-medium text-foreground whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <User className="size-3 text-muted-foreground shrink-0" />
                            <span>{row.actor_name}</span>
                          </div>
                        </td>

                        {/* Action */}
                        <td className="px-3 py-2.5 font-medium whitespace-nowrap">
                          <Badge variant="outline" className="font-normal text-[11px]">
                            {formatAction(row.action, row.entity_type)}
                          </Badge>
                        </td>

                        {/* Record link */}
                        <td className="px-3 py-2.5 font-mono text-foreground whitespace-nowrap">
                          {row.file_id ? (
                            <Link
                              href={`/files/${row.file_id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="text-primary hover:underline font-semibold"
                            >
                              <bdi>{row.file_number || 'Dossier'}</bdi>
                            </Link>
                          ) : row.entity_type === 'clients' && row.entity_id ? (
                            <Link
                              href={`/clients/${row.entity_id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="text-primary hover:underline font-semibold"
                            >
                              <bdi>{row.client_name || row.entity_id.slice(0, 8)}</bdi>
                            </Link>
                          ) : (
                            <span className="text-muted-foreground font-sans">
                              {t.has(`entities.${row.entity_type}` as Parameters<typeof t.has>[0])
                                ? (t as unknown as (k: string) => string)(`entities.${row.entity_type}`)
                                : row.entity_type.replace(/_/g, ' ')}
                            </span>
                          )}
                        </td>

                        {/* Summary */}
                        <td className="px-3 py-2.5 text-muted-foreground truncate max-w-xs">
                          {hasDiff
                            ? changesKeys
                                .slice(0, 3)
                                .map((k) => formatColumnLabel(row.entity_type, k))
                                .join(', ') + (changesKeys.length > 3 ? '...' : '')
                            : '—'}
                        </td>
                      </tr>

                      {/* Expanded Diff Row */}
                      {isExpanded && hasDiff && (
                        <tr className="bg-muted/10 border-b border-border/80">
                          <td colSpan={6} className="p-4 ps-11">
                            <div className="space-y-2 max-w-3xl">
                              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                                {t('diff.title')}
                              </div>
                              <div className="grid grid-cols-1 gap-2">
                                {changesKeys.map((colKey) => {
                                  const changeItem = row.changes[colKey];
                                  const isFieldExpanded = Boolean(
                                    expandedFields[`${row.id}_${colKey}`]
                                  );

                                  let oldVal = changeItem?.old !== undefined ? changeItem.old : null;
                                  let newVal = changeItem?.new !== undefined ? changeItem.new : null;

                                  if (typeof oldVal === 'object' && oldVal !== null) {
                                    oldVal = JSON.stringify(oldVal);
                                  }
                                  if (typeof newVal === 'object' && newVal !== null) {
                                    newVal = JSON.stringify(newVal);
                                  }

                                  const oldStr = oldVal !== null && oldVal !== '' ? String(oldVal) : '—';
                                  const newStr = newVal !== null && newVal !== '' ? String(newVal) : '—';

                                  const isLong = oldStr.length > 100 || newStr.length > 100;

                                  return (
                                    <div
                                      key={colKey}
                                      className="p-2.5 rounded border border-border/60 bg-card text-xs flex flex-col gap-1.5"
                                    >
                                      <div className="font-semibold text-foreground">
                                        {formatColumnLabel(row.entity_type, colKey)}
                                      </div>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                        <div className="bg-destructive-subtle/30 text-destructive-subtle-foreground p-2 rounded border border-destructive/20">
                                          <span className="text-[10px] font-semibold text-destructive block mb-0.5">
                                            {t('diff.oldValue')}
                                          </span>
                                          <div className="font-mono break-all whitespace-pre-wrap">
                                            <bdi>
                                              {isLong && !isFieldExpanded
                                                ? `${oldStr.slice(0, 100)}...`
                                                : oldStr}
                                            </bdi>
                                          </div>
                                        </div>

                                        <div className="bg-success-subtle/30 text-success-subtle-foreground p-2 rounded border border-success/20">
                                          <span className="text-[10px] font-semibold text-success block mb-0.5">
                                            {t('diff.newValue')}
                                          </span>
                                          <div className="font-mono break-all whitespace-pre-wrap">
                                            <bdi>
                                              {isLong && !isFieldExpanded
                                                ? `${newStr.slice(0, 100)}...`
                                                : newStr}
                                            </bdi>
                                          </div>
                                        </div>
                                      </div>

                                      {isLong && (
                                        <button
                                          type="button"
                                          onClick={() => toggleField(`${row.id}_${colKey}`)}
                                          className="text-[11px] text-primary hover:underline self-start pt-1 font-medium"
                                        >
                                          {isFieldExpanded ? t('diff.showLess') : t('diff.showMore')}
                                        </button>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground pt-2">
          <span>
            {t('paginationInfo', { page: currentPage, totalPages, total: totalCount })}
          </span>
          <div className="flex items-center gap-2">
            {currentPage > 1 && (
              <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                <Link
                  href={{
                    pathname,
                    query: {
                      ...Object.fromEntries(searchParams.entries()),
                      page: currentPage - 1,
                    },
                  }}
                >
                  {t('previous')}
                </Link>
              </Button>
            )}
            {currentPage < totalPages && (
              <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                <Link
                  href={{
                    pathname,
                    query: {
                      ...Object.fromEntries(searchParams.entries()),
                      page: currentPage + 1,
                    },
                  }}
                >
                  {t('next')}
                </Link>
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
