import React from 'react';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { resolveLocale } from '@/lib/i18n/locale';
import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getContext, can } from '@/lib/auth/context';
import { NoPermission } from '@/components/ui/no-permission';
import { PageHeader } from '@/components/ui/page-header';
import {
  AuditLogTable,
  AuditLogRow,
  TeamMemberOption,
} from '@/components/audit/audit-log-table';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('audit');
  return { title: `${t('title')} · Transit DZ` };
}

interface AuditPageProps {
  searchParams: Promise<{
    page?: string;
    from?: string;
    to?: string;
    actor?: string;
    entity?: string;
    action?: string;
    file?: string;
  }>;
}

export default async function AuditPage(props: AuditPageProps) {
  const context = await getContext();
  if (!context || !can(context, 'audit.read') || !context.firm?.id) {
    return <NoPermission />;
  }

  const cookieStore = await cookies();
  const locale = resolveLocale(cookieStore.get('locale')?.value);
  const t = await getTranslations('audit');

  const params = await props.searchParams;
  const page = Math.max(1, parseInt(params.page || '1', 10));
  const pageSize = 25;
  const firmId = context.firm.id;

  const supabase = await createClient();

  // 1. Fetch team members for actor filter
  const { data: teamData } = await supabase
    .from('team_members')
    .select('user_id, full_name')
    .eq('firm_id', firmId);

  const members: TeamMemberOption[] = (teamData || []).map((m) => ({
    id: m.user_id,
    name: m.full_name,
  }));

  const memberNameMap = new Map<string, string>();
  members.forEach((m) => memberNameMap.set(m.id, m.name));

  // 2. Build audit query
  let query = supabase
    .from('audit_log')
    .select(
      'id, firm_id, actor_id, action, entity_type, entity_id, file_id, changes, created_at',
      { count: 'exact' }
    )
    .eq('firm_id', firmId);

  if (params.actor && params.actor !== 'all') {
    query = query.eq('actor_id', params.actor);
  }

  if (params.entity && params.entity !== 'all') {
    query = query.eq('entity_type', params.entity);
  }

  if (params.file) {
    query = query.eq('file_id', params.file);
  }

  if (params.action && params.action !== 'all') {
    query = query.eq('action', params.action);
  }

  if (params.from) {
    query = query.gte('created_at', `${params.from}T00:00:00Z`);
  }

  if (params.to) {
    query = query.lte('created_at', `${params.to}T23:59:59Z`);
  }

  // Order newest first
  query = query.order('created_at', { ascending: false }).order('id', { ascending: false });

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data: rawRows, count: totalCount } = await query;

  // 3. Resolve file numbers and client names for the current page
  const fileIds = Array.from(
    new Set((rawRows || []).map((r) => r.file_id).filter(Boolean) as string[])
  );

  const clientEntityIds = Array.from(
    new Set(
      (rawRows || [])
        .filter((r) => r.entity_type === 'clients' && r.entity_id)
        .map((r) => r.entity_id as string)
    )
  );

  // Additional actor IDs not in active team
  const actorIds = Array.from(
    new Set(
      (rawRows || [])
        .map((r) => r.actor_id)
        .filter((id): id is string => id !== null && !memberNameMap.has(id))
    )
  );

  const [filesRes, clientsRes, extraProfilesRes] = await Promise.all([
    fileIds.length > 0
      ? supabase.from('shipping_files').select('id, number').in('id', fileIds)
      : { data: [] },
    clientEntityIds.length > 0
      ? supabase.from('clients').select('id, name').in('id', clientEntityIds)
      : { data: [] },
    actorIds.length > 0
      ? supabase.from('profiles').select('id, full_name').in('id', actorIds)
      : { data: [] },
  ]);

  const fileMap = new Map<string, string>();
  (filesRes.data || []).forEach((f) => fileMap.set(f.id, f.number));

  const clientMap = new Map<string, string>();
  (clientsRes.data || []).forEach((c) => clientMap.set(c.id, c.name));

  (extraProfilesRes.data || []).forEach((p) => memberNameMap.set(p.id, p.full_name));

  const rows: AuditLogRow[] = (rawRows || []).map((r) => {
    let actorName = t('systemActor');
    if (r.actor_id) {
      actorName = memberNameMap.get(r.actor_id) || r.actor_id.slice(0, 8);
    }

    return {
      id: r.id,
      firm_id: r.firm_id,
      actor_id: r.actor_id,
      actor_name: actorName,
      action: r.action,
      entity_type: r.entity_type,
      entity_id: r.entity_id,
      file_id: r.file_id,
      file_number: r.file_id ? fileMap.get(r.file_id) || null : null,
      client_name:
        r.entity_type === 'clients' && r.entity_id ? clientMap.get(r.entity_id) || null : null,
      changes: (r.changes as Record<string, { old?: unknown; new?: unknown }>) || {},
      created_at: r.created_at,
    };
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('description')}
      />

      <AuditLogTable
        rows={rows}
        totalCount={totalCount || 0}
        currentPage={page}
        pageSize={pageSize}
        members={members}
        locale={locale}
      />
    </div>
  );
}
