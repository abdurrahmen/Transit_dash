import { cookies } from 'next/headers';
import { getTranslations } from 'next-intl/server';
import { resolveLocale } from '@/lib/i18n/locale';
import { SidebarContent, type NavGroup } from './sidebar-content';
import { SidebarDrawer } from './sidebar-drawer';
import type { AppUserContext } from '@/lib/auth/types';
import type { PermissionKey } from '@/lib/domain/permissions';

interface SidebarProps {
  context?: AppUserContext | null;
}

function hasPermission(context: AppUserContext | null | undefined, perm: PermissionKey): boolean {
  if (!context) return true; // Default show in preview or unhydrated states
  return context.permissions.includes(perm);
}

/**
 * Navigation data helper.
 */
async function getNavData(context?: AppUserContext | null) {
  const cookieStore = await cookies();
  const isCollapsed = cookieStore.get('sidebar-collapsed')?.value === 'true';
  const locale = resolveLocale(cookieStore.get('locale')?.value);
  const t = await getTranslations('nav');

  const groups: NavGroup[] = [];

  // 1. Group Work
  const workItems = [
    { labelKey: 'dashboard', label: t('dashboard'), href: '/dashboard' },
  ];
  if (hasPermission(context, 'files.read_all') || hasPermission(context, 'files.create') || hasPermission(context, 'files.update')) {
    workItems.push({ labelKey: 'files', label: t('files'), href: '/files' });
  }
  if (hasPermission(context, 'clients.read')) {
    workItems.push({ labelKey: 'clients', label: t('clients'), href: '/clients' });
  }
  workItems.push({ labelKey: 'calculator', label: t('calculator'), href: '/calculator' });
  groups.push({ labelKey: 'groupWork', label: t('groupWork'), items: workItems });

  // 2. Group Checks
  const checkItems = [];
  if (hasPermission(context, 'documents.read')) {
    checkItems.push({ labelKey: 'documents', label: t('documents'), href: '/documents' });
  }
  if (hasPermission(context, 'authorisations.read')) {
    checkItems.push({ labelKey: 'authorisations', label: t('authorisations'), href: '/authorisations' });
  }
  if (checkItems.length > 0) {
    groups.push({ labelKey: 'groupChecks', label: t('groupChecks'), items: checkItems });
  }

  // 3. Group Team
  const teamItems = [];
  if (hasPermission(context, 'members.read') || hasPermission(context, 'delegates.read')) {
    teamItems.push({ labelKey: 'team', label: t('team'), href: '/team' });
  }
  if (teamItems.length > 0) {
    groups.push({ labelKey: 'groupTeam', label: t('groupTeam'), items: teamItems });
  }

  // 4. Group Admin
  const adminItems = [
    { labelKey: 'settings', label: t('settings'), href: '/settings' },
  ];
  if (hasPermission(context, 'audit.read')) {
    adminItems.push({ labelKey: 'audit', label: t('audit'), href: '/audit' });
  }
  groups.push({ labelKey: 'groupAdmin', label: t('groupAdmin'), items: adminItems });

  const firmName = context?.firm?.name;
  const user = context?.profile ? {
    name: context.profile.full_name,
    email: context.profile.email,
  } : undefined;

  return { isCollapsed, locale, navigationGroups: groups, firmName, user };
}

/**
 * Desktop Sidebar Component.
 */
export async function Sidebar({ context }: SidebarProps = {}) {
  const { isCollapsed, locale, navigationGroups, firmName, user } = await getNavData(context);
  const tA11y = await getTranslations('a11y');

  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  return (
    <nav
      dir={dir}
      className="hidden lg:block shrink-0 bg-sidebar text-sidebar-foreground border-e border-sidebar-border transition-[width] duration-[var(--duration-base)] ease-[var(--ease-in-out)]"
      style={{
        width: isCollapsed ? '64px' : '248px',
        direction: dir,
      }}
      aria-label={tA11y('mainNav')}
    >
      <SidebarContent
        isCollapsed={isCollapsed}
        locale={locale}
        navigationGroups={navigationGroups}
        firmName={firmName}
        user={user}
      />
    </nav>
  );
}

/**
 * Mobile Navigation Drawer.
 */
export async function MobileSidebar({ context }: SidebarProps = {}) {
  const { locale, navigationGroups, firmName, user } = await getNavData(context);

  return (
    <div className="lg:hidden">
      <SidebarDrawer>
        <SidebarContent
          isCollapsed={false}
          locale={locale}
          navigationGroups={navigationGroups}
          firmName={firmName}
          user={user}
        />
      </SidebarDrawer>
    </div>
  );
}
