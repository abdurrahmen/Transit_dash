import * as React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Users } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { WidgetCard } from './widget-card';

export async function TeamWorkloadWidget() {
  const t = await getTranslations('dashboard.widgets.team_workload');
  const supabase = await createClient();

  // 1. Fetch active members with their profiles
  const { data: membersData } = await supabase
    .from('memberships')
    .select(`
      user_id,
      profiles:user_id (id, full_name)
    `)
    .eq('status', 'active');

  const members = (membersData || []).map((m) => {
    const p = m.profiles as unknown as { id: string; full_name: string } | null;
    return {
      userId: m.user_id,
      fullName: p?.full_name || 'Collaborateur',
    };
  });

  // 2. Fetch open files counts grouped by assigned_to
  const { data: openFiles } = await supabase
    .from('shipping_files')
    .select('assigned_to')
    .eq('status', 'open');

  const countsByAssignee = new Map<string, number>();
  let unassignedCount = 0;

  for (const f of openFiles || []) {
    if (f.assigned_to) {
      countsByAssignee.set(
        f.assigned_to,
        (countsByAssignee.get(f.assigned_to) || 0) + 1
      );
    } else {
      unassignedCount++;
    }
  }

  // Build rows: all active members + Unassigned
  const workloadList: Array<{ id: string | null; name: string; count: number }> = members.map(
    (m) => ({
      id: m.userId,
      name: m.fullName,
      count: countsByAssignee.get(m.userId) || 0,
    })
  );

  if (unassignedCount > 0 || workloadList.length === 0) {
    workloadList.push({
      id: null,
      name: t('unassigned'),
      count: unassignedCount,
    });
  }

  // Sort highest count first
  workloadList.sort((a, b) => b.count - a.count);

  const maxCount = Math.max(1, ...workloadList.map((w) => w.count));

  return (
    <WidgetCard
      title={t('title')}
      icon={<Users className="size-5 text-primary" />}
      viewAllHref="/files"
      viewAllLabel={t('viewAll')}
    >
      <div className="space-y-3">
        {workloadList.map((item) => {
          const percentage = Math.round((item.count / maxCount) * 100);
          const href = item.id ? `/files?assignee=${item.id}` : '/files?assignee=none';

          return (
            <Link
              key={item.id ?? 'unassigned'}
              href={href}
              className="group block rounded-md p-1.5 -mx-1.5 hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-medium text-foreground group-hover:text-primary transition-colors truncate max-w-[170px]">
                  {item.name}
                </span>
                <span className="font-mono text-muted-foreground font-semibold">
                  {item.count}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-muted overflow-hidden" dir="ltr">
                <div
                  className="h-full bg-primary/80 rounded-full transition-all group-hover:bg-primary"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </Link>
          );
        })}
      </div>
    </WidgetCard>
  );
}
