import { headers, cookies } from 'next/headers';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ChevronRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { can } from '@/lib/auth/context';
import { resolveLocale, type Locale } from '@/lib/i18n/locale';
import { LanguageSwitch } from './language-switch';
import { ThemeMenu } from './theme-menu';
import { UserMenu } from './user-menu';
import { TopbarSearchTrigger } from './topbar-search-trigger';
import { NotificationsPopover } from './notifications-popover';
import type { AppUserContext } from '@/lib/auth/types';
import type { NotificationRecord } from '@/lib/domain/notifications';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

async function getBreadcrumbs(pathname: string): Promise<BreadcrumbItem[]> {
  const t = await getTranslations('breadcrumb');
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0 || (segments.length === 1 && segments[0] === 'dashboard')) {
    return [{ label: t('dashboard') }];
  }

  const breadcrumbs: BreadcrumbItem[] = [
    { label: t('home'), href: '/dashboard' }
  ];

  let currentPath = '';
  for (const segment of segments) {
    if (segment === 'dashboard') continue;
    currentPath += `/${segment}`;
    const label = t.has(segment as Parameters<typeof t.has>[0])
      ? t(segment as Parameters<typeof t>[0])
      : segment;

    breadcrumbs.push({
      label,
      href: currentPath
    });
  }

  return breadcrumbs;
}

interface TopbarProps {
  mobileMenu?: React.ReactNode;
  context?: AppUserContext | null;
}

export async function Topbar({ mobileMenu, context }: TopbarProps = {}) {
  let pathname = '/dashboard';
  try {
    const headersList = await headers();
    pathname = headersList.get('x-pathname') || '/dashboard';
  } catch {
    pathname = '/dashboard';
  }

  let locale: Locale = 'fr';
  try {
    const cookieStore = await cookies();
    locale = resolveLocale(cookieStore.get('locale')?.value);
  } catch {
    locale = 'fr';
  }

  const breadcrumbs = await getBreadcrumbs(pathname);
  const tSearch = await getTranslations('search');

  const user = context?.profile ? {
    name: context.profile.full_name,
    email: context.profile.email,
  } : undefined;

  // Fetch notifications and live deadline risk count
  let notifications: NotificationRecord[] = [];
  let unreadNotificationsCount = 0;
  let deadlinesAtRiskCount = 0;

  if (context?.user?.id) {
    try {
      const supabase = await createClient();
      const [notifsRes, unreadRes, deadlinesRes] = await Promise.all([
        supabase
          .from('notifications')
          .select('id, firm_id, user_id, type, file_id, payload, read_at, created_at')
          .eq('user_id', context.user.id)
          .order('created_at', { ascending: false })
          .limit(8),
        supabase
          .from('notifications')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', context.user.id)
          .is('read_at', null),
        supabase
          .from('file_deadlines')
          .select('file_id', { count: 'exact', head: true })
          .in('severity', ['overdue', 'soon']),
      ]);

      notifications = (notifsRes.data as NotificationRecord[]) || [];
      unreadNotificationsCount = unreadRes.count || 0;
      deadlinesAtRiskCount = deadlinesRes.count || 0;
    } catch {
      // Safe fallback if supabase client cannot be created
    }
  }

  const canCreateFile = can(context || null, 'files.create');
  const canCreateClient = can(context || null, 'clients.write');

  return (
    <header
      className="flex h-14 items-center justify-between border-b border-border bg-card px-4"
      aria-label="Application topbar"
    >
      {/* Start: Mobile drawer trigger + Breadcrumb Navigation */}
      <div className="flex items-center gap-2">
        {mobileMenu}
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-2 text-sm">
            {breadcrumbs.map((item, index) => {
              const isLast = index === breadcrumbs.length - 1;

              return (
                <li key={`${item.href || item.label}-${index}`} className="flex items-center gap-2">
                  {!isLast && item.href ? (
                    <>
                      <Link
                        href={item.href}
                        className="text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {item.label}
                      </Link>
                      <ChevronRight className="size-4 text-muted-foreground rtl:-scale-x-100" aria-hidden="true" />
                    </>
                  ) : (
                    <span className="font-medium text-foreground">
                      {item.label}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      {/* End: Global Search + Notifications + LanguageSwitch + ThemeMenu + User Menu */}
      <div className="flex items-center gap-2">
        {context?.user?.id && (
          <>
            <TopbarSearchTrigger
              userId={context.user.id}
              canCreateFile={canCreateFile}
              canCreateClient={canCreateClient}
              label={tSearch('triggerLabel')}
            />

            <NotificationsPopover
              notifications={notifications}
              unreadCount={unreadNotificationsCount}
              deadlinesAtRiskCount={deadlinesAtRiskCount}
              locale={locale}
            />
          </>
        )}

        <LanguageSwitch currentLocale={locale} />
        <ThemeMenu />
        <UserMenu user={user} />
      </div>
    </header>
  );
}
