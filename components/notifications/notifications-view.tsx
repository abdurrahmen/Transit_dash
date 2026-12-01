'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { CheckCheck, Bell, UserCheck, FileX, Users, FileCheck, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/ui/page-header';
import { formatDate } from '@/lib/format/dates';
import {
  NotificationRecord,
  getNotificationUrl,
  formatNotificationMessage,
} from '@/lib/domain/notifications';
import { markNotificationsReadAction } from '@/app/(app)/notifications/actions';

interface NotificationsViewProps {
  initialNotifications: NotificationRecord[];
  totalCount: number;
  unreadCount: number;
  activeTab: 'all' | 'unread';
  page: number;
  pageSize: number;
  locale: 'fr' | 'ar';
}

export function NotificationsView({
  initialNotifications,
  totalCount,
  unreadCount: propUnreadCount,
  activeTab,
  page,
  pageSize,
  locale,
}: NotificationsViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useTranslations('notifications');
  const tMessages = useTranslations('notifications.messages');
  const tRoles = useTranslations('team.roles');
  const [unreadCount, setUnreadCount] = React.useState(propUnreadCount);
  const [items, setItems] = React.useState(initialNotifications);

  const [prevProps, setPrevProps] = React.useState({ count: propUnreadCount, list: initialNotifications });

  if (prevProps.count !== propUnreadCount || prevProps.list !== initialNotifications) {
    setPrevProps({ count: propUnreadCount, list: initialNotifications });
    setItems(initialNotifications);
    setUnreadCount(propUnreadCount);
  }

  const handleTabChange = (val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', val);
    params.delete('page');
    router.push(`/notifications?${params.toString()}`);
  };

  const handleMarkAllRead = async () => {
    setUnreadCount(0);
    setItems((prev) =>
      prev.map((n) => ({ ...n, read_at: n.read_at || new Date().toISOString() }))
    );
    await markNotificationsReadAction(null);
    router.refresh();
  };

  const handleItemClick = async (n: NotificationRecord) => {
    if (!n.read_at) {
      setUnreadCount((c) => Math.max(0, c - 1));
      setItems((prev) =>
        prev.map((item) =>
          item.id === n.id ? { ...item, read_at: new Date().toISOString() } : item
        )
      );
      markNotificationsReadAction(n.id).catch(() => {});
    }
    const targetUrl = getNotificationUrl(n);
    router.push(targetUrl);
  };

  const getIcon = (type: NotificationRecord['type']) => {
    switch (type) {
      case 'file_assigned':
        return <UserCheck className="size-4 text-primary shrink-0" />;
      case 'document_rejected':
        return <FileX className="size-4 text-destructive shrink-0" />;
      case 'invitation_accepted':
        return <Users className="size-4 text-teal shrink-0" />;
      case 'roles_changed':
        return <FileCheck className="size-4 text-primary shrink-0" />;
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('pageTitle')}
        description={t('pageDescription')}
        actions={
          unreadCount > 0 ? (
            <Button
              variant="outline"
              size="sm"
              onClick={handleMarkAllRead}
              className="gap-1.5 text-xs h-9"
            >
              <CheckCheck className="size-4" />
              <span>{t('markAllAsRead')}</span>
            </Button>
          ) : undefined
        }
      />

      <div className="flex items-center justify-between border-b pb-3">
        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <TabsList>
            <TabsTrigger value="all">{t('tabs.all')}</TabsTrigger>
            <TabsTrigger value="unread" className="gap-1.5">
              <span>{t('tabs.unread')}</span>
              {unreadCount > 0 && (
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-primary-subtle text-primary font-semibold">
                  {unreadCount}
                </span>
              )}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {items.length === 0 ? (
        <div className="py-16 text-center border rounded-lg bg-card p-8">
          <Bell className="size-10 text-muted-foreground/50 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-foreground">{t('emptyTitle')}</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
            {activeTab === 'unread' ? t('emptyUnreadDesc') : t('emptyAllDesc')}
          </p>
        </div>
      ) : (
        <div className="bg-card border rounded-lg shadow-xs overflow-hidden divide-y divide-border/60">
          {items.map((n) => {
            const isUnread = !n.read_at;
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => handleItemClick(n)}
                className={`w-full text-start p-4 flex items-start gap-4 transition-colors hover:bg-muted/40 ${
                  isUnread ? 'bg-primary-subtle/20' : ''
                }`}
              >
                <div className="mt-1 p-2 rounded-full bg-muted/70">{getIcon(n.type)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <p className={`text-sm ${isUnread ? 'font-semibold text-foreground' : 'text-foreground/80'}`}>
                      {formatNotificationMessage(
                        n,
                        (key, values) => tMessages(key, values),
                        (roleKey) =>
                          tRoles.has(roleKey as Parameters<typeof tRoles.has>[0])
                            ? tRoles(roleKey as Parameters<typeof tRoles>[0])
                            : roleKey,
                        locale,
                      )}
                    </p>
                    {isUnread && (
                      <span className="size-2 rounded-full bg-primary shrink-0" />
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground font-mono">
                    {formatDate(n.created_at, 'short')}
                  </span>
                </div>
                <ArrowRight className="size-4 text-muted-foreground shrink-0 self-center rtl:-scale-x-100 opacity-60" />
              </button>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground pt-4">
          <span>
            {t('paginationInfo', { page, totalPages, total: totalCount })}
          </span>
          <div className="flex items-center gap-2">
            {page > 1 && (
              <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                <Link href={`/notifications?tab=${activeTab}&page=${page - 1}`}>
                  {t('previous')}
                </Link>
              </Button>
            )}
            {page < totalPages && (
              <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                <Link href={`/notifications?tab=${activeTab}&page=${page + 1}`}>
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
