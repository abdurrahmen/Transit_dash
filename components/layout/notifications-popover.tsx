'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Bell, CheckCheck, AlertTriangle, ArrowRight, FileCheck, FileX, Users, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { formatDate } from '@/lib/format/dates';
import {
  NotificationRecord,
  getNotificationUrl,
  formatNotificationMessage,
} from '@/lib/domain/notifications';
import { markNotificationsReadAction } from '@/app/(app)/notifications/actions';

interface NotificationsPopoverProps {
  notifications: NotificationRecord[];
  unreadCount: number;
  deadlinesAtRiskCount: number;
  locale: 'fr' | 'ar';
}

export function NotificationsPopover({
  notifications,
  unreadCount: initialUnreadCount,
  deadlinesAtRiskCount,
  locale,
}: NotificationsPopoverProps) {
  const router = useRouter();
  const t = useTranslations('notifications');
  const tMessages = useTranslations('notifications.messages');
  const tRoles = useTranslations('team.roles');
  const [open, setOpen] = React.useState(false);
  const [unreadCount, setUnreadCount] = React.useState(initialUnreadCount);
  const [localNotifications, setLocalNotifications] = React.useState(notifications);

  const [prevCount, setPrevCount] = React.useState(initialUnreadCount);
  const [prevList, setPrevList] = React.useState(notifications);

  if (prevCount !== initialUnreadCount || prevList !== notifications) {
    setPrevCount(initialUnreadCount);
    setPrevList(notifications);
    setUnreadCount(initialUnreadCount);
    setLocalNotifications(notifications);
  }

  // Refresh on visibility change (when window regains focus)
  React.useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        router.refresh();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [router]);

  const handleMarkAllRead = async () => {
    setUnreadCount(0);
    setLocalNotifications((prev) =>
      prev.map((n) => ({ ...n, read_at: n.read_at || new Date().toISOString() }))
    );
    await markNotificationsReadAction(null);
    router.refresh();
  };

  const handleItemClick = async (n: NotificationRecord) => {
    setOpen(false);
    if (!n.read_at) {
      setUnreadCount((c) => Math.max(0, c - 1));
      setLocalNotifications((prev) =>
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

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative size-8 rounded-full text-muted-foreground hover:text-foreground"
          aria-label={t('bellLabel')}
        >
          <Bell className="size-4" />
          {unreadCount > 0 && (
            <span className="absolute top-1 end-1 flex size-2 items-center justify-center rounded-full bg-destructive ring-2 ring-card" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-80 sm:w-96 p-0 shadow-lg border-border"
        sideOffset={8}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border/60">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm text-foreground">{t('title')}</span>
            {unreadCount > 0 && (
              <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-full bg-primary-subtle text-primary">
                {unreadCount}
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleMarkAllRead}
              className="text-xs h-7 text-muted-foreground hover:text-primary gap-1 px-2"
            >
              <CheckCheck className="size-3.5" />
              <span>{t('markAllAsRead')}</span>
            </Button>
          )}
        </div>

        {/* Live Deadline Risk Banner */}
        {deadlinesAtRiskCount > 0 && (
          <Link
            href="/files?view=attention"
            onClick={() => setOpen(false)}
            className="flex items-center justify-between px-4 py-2.5 bg-warning-subtle/50 hover:bg-warning-subtle text-warning-foreground border-b border-warning/20 transition-colors text-xs font-medium"
          >
            <div className="flex items-center gap-2 truncate pe-2">
              <AlertTriangle className="size-3.5 text-warning shrink-0" />
              <span className="truncate">
                {t('deadlinesAtRisk', { count: deadlinesAtRiskCount })}
              </span>
            </div>
            <ArrowRight className="size-3.5 shrink-0 rtl:-scale-x-100" />
          </Link>
        )}

        {/* Notifications list */}
        <div className="max-h-[360px] overflow-y-auto divide-y divide-border/40">
          {localNotifications.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              {t('empty')}
            </div>
          ) : (
            localNotifications.slice(0, 8).map((n) => {
              const isUnread = !n.read_at;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleItemClick(n)}
                  className={`w-full text-start px-4 py-3 flex items-start gap-3 transition-colors hover:bg-muted/50 ${
                    isUnread ? 'bg-muted/20 font-medium' : ''
                  }`}
                >
                  <div className="mt-0.5">{getIcon(n.type)}</div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-xs leading-snug ${isUnread ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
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
                    <span className="text-[10px] text-muted-foreground font-mono mt-1 block">
                      {formatDate(n.created_at, 'short')}
                    </span>
                  </div>
                  {isUnread && (
                    <span className="size-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-2 border-t border-border/60 bg-muted/20 text-center">
          <Button asChild variant="ghost" size="sm" className="w-full text-xs h-7 text-muted-foreground hover:text-foreground">
            <Link href="/notifications" onClick={() => setOpen(false)}>
              {t('viewAll')}
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
