import { Suspense } from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Plus } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getContext, can } from '@/lib/auth/context';
import { buildSearchPattern } from '@/lib/search';
import type { Database } from '@/types/database';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { FileListToolbar } from '@/components/files/file-list-toolbar';
import { FileListTable, FileListItem } from '@/components/files/file-list-table';
import type { AssigneeOption } from '@/components/files/file-header-actions';
import type { ClientOption } from '@/components/ui/client-combobox';

interface FilesPageProps {
  searchParams: Promise<{
    q?: string;
    view?: string;
    stage?: string;
    status?: string;
    assignee?: string;
    client?: string;
    declaration?: string;
    channel?: string;
    deadline?: string;
    page?: string;
    size?: string;
  }>;
}

export default async function FilesPage({ searchParams }: FilesPageProps) {
  const t = await getTranslations('files.list');
  const params = await searchParams;
  const context = await getContext();

  const currentView = params.view || 'open';
  const page = Math.max(1, parseInt(params.page || '1', 10));
  const pageSize = Math.max(10, Math.min(100, parseInt(params.size || '25', 10)));

  const supabase = await createClient();

  // 1. Fetch team members for assignee filters and dialogs
  const { data: teamMembers } = await supabase
    .from('team_members')
    .select('id, user_id, full_name, status')
    .eq('status', 'active');

  const assignees: AssigneeOption[] = (teamMembers || []).map((m) => ({
    userId: m.user_id,
    name: m.full_name,
  }));

  // 2. Fetch clients for filter
  const { data: clientRows } = await supabase
    .from('clients')
    .select('id, name, nif, city, archived_at')
    .is('archived_at', null)
    .order('name');

  const clients: ClientOption[] = clientRows || [];

  // 3. Build query for file_list view
  let query = supabase.from('file_list').select(
    'id, firm_id, number, stage, status, client_id, client_name, assigned_to, assignee_name, goods_description, arrived_on, declaration_status, customs_channel, next_deadline_on, next_deadline_kind, next_deadline_severity, missing_count, updated_at, created_at, search_text',
    { count: 'exact' }
  );

  // Apply Quick Views
  if (currentView === 'mine') {
    if (context?.user?.id) {
      query = query.eq('assigned_to', context.user.id).eq('status', 'open');
    }
  } else if (currentView === 'attention') {
    query = query
      .eq('status', 'open')
      .in('next_deadline_severity', ['overdue', 'soon']);
  } else if (currentView === 'closed') {
    query = query.in('status', ['closed', 'cancelled']);
  } else {
    // Default 'open'
    query = query.eq('status', 'open');
  }

  // Apply Search
  const searchPattern = buildSearchPattern(params.q);
  if (searchPattern) {
    query = query.ilike('search_text', searchPattern);
  }

  // Apply Filter: Stage
  if (params.stage && params.stage !== 'all') {
    query = query.eq('stage', params.stage as Database['public']['Enums']['stage_key']);
  }

  // Apply Filter: Assignee
  if (params.assignee && params.assignee !== 'all') {
    if (params.assignee === 'me') {
      if (context?.user?.id) {
        query = query.eq('assigned_to', context.user.id);
      }
    } else if (params.assignee === 'none') {
      query = query.is('assigned_to', null);
    } else {
      query = query.eq('assigned_to', params.assignee);
    }
  }

  // Apply Filter: Client
  if (params.client && params.client !== 'all') {
    query = query.eq('client_id', params.client);
  }

  // Apply Filter: Channel
  if (params.channel && params.channel !== 'all') {
    if (params.channel === 'none') {
      query = query.is('customs_channel', null);
    } else {
      query = query.eq('customs_channel', params.channel as Database['public']['Enums']['customs_channel']);
    }
  }

  // Apply Filter: Deadline severity
  if (params.deadline && params.deadline !== 'all') {
    if (params.deadline === 'none') {
      query = query.is('next_deadline_on', null);
    } else {
      query = query.eq('next_deadline_severity', params.deadline as 'overdue' | 'soon' | 'ok');
    }
  }

  // Sorting: newest updated first
  query = query.order('updated_at', { ascending: false });

  // Pagination range
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data: files, count } = await query;

  const canCreate = can(context, 'files.create');
  const canAssign = can(context, 'files.assign');

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('pageTitle')}
        description={t('pageDescription')}
        actions={
          canCreate ? (
            <Button asChild className="gap-1.5 text-xs h-9">
              <Link href="/files/new">
                <Plus className="size-4" />
                <span>{t('newFileButton')}</span>
              </Link>
            </Button>
          ) : undefined
        }
      />

      <FileListToolbar
        currentView={currentView}
        assignees={assignees}
        clients={clients}
        canAssign={canAssign}
        canExport={can(context, 'files.read_all')}
      />

      <Suspense fallback={<div className="py-12 text-center text-xs text-muted-foreground">{t('loading')}</div>}>
        <FileListTable
          files={(files as FileListItem[]) || []}
          totalCount={count || 0}
          currentPage={page}
          pageSize={pageSize}
          canCreate={canCreate}
          canAssign={canAssign}
          assignees={assignees}
          isAttentionView={currentView === 'attention'}
        />
      </Suspense>
    </div>
  );
}
