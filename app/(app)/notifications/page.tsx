import React from 'react';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { resolveLocale } from '@/lib/i18n/locale';
import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getContext } from '@/lib/auth/context';
import { NoPermission } from '@/components/ui/no-permission';
import { NotificationsView } from '@/components/notifications/notifications-view';
import type { NotificationRecord } from '@/lib/domain/notifications';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('notifications');
  return { title: `${t('pageTitle')} · Transit DZ` };
}

interface NotificationsPageProps {
  searchParams: Promise<{
    tab?: 'all' | 'unread';
    page?: string;
  }>;
}

export default async function NotificationsPage(props: NotificationsPageProps) {
  const context = await getContext();
  if (!context?.user?.id) {
    return <NoPermission />;
  }

  const cookieStore = await cookies();
  const locale = resolveLocale(cookieStore.get('locale')?.value);

  const params = await props.searchParams;
  const activeTab = params.tab === 'unread' ? 'unread' : 'all';
  const page = Math.max(1, parseInt(params.page || '1', 10));
  const pageSize = 25;

  const supabase = await createClient();

  // 1. Count unread
  const { count: unreadCount } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', context.user.id)
    .is('read_at', null);

  // 2. Fetch notifications for current tab
  let query = supabase
    .from('notifications')
    .select('id, firm_id, user_id, type, file_id, payload, read_at, created_at', { count: 'exact' })
    .eq('user_id', context.user.id);

  if (activeTab === 'unread') {
    query = query.is('read_at', null);
  }

  query = query.order('created_at', { ascending: false });

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data: notifications, count: totalCount } = await query;

  return (
    <NotificationsView
      initialNotifications={(notifications as NotificationRecord[]) || []}
      totalCount={totalCount || 0}
      unreadCount={unreadCount || 0}
      activeTab={activeTab}
      page={page}
      pageSize={pageSize}
      locale={locale}
    />
  );
}
