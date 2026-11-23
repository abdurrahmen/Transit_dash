import { cookies } from 'next/headers';
import { getTranslations } from 'next-intl/server';
import { 
  LayoutDashboard, 
  FolderOpen, 
  Users, 
  FileText, 
  FileCheck, 
  UserCog, 
  Bell, 
  Settings, 
  ClipboardList 
} from 'lucide-react';
import { SidebarContent } from './sidebar-content';
import { SidebarDrawer } from './sidebar-drawer';

/**
 * Navigation data helper.
 */
async function getNavData() {
  const cookieStore = await cookies();
  const isCollapsed = cookieStore.get('sidebar-collapsed')?.value === 'true';
  const locale = cookieStore.get('locale')?.value || 'fr';
  const t = await getTranslations('nav');
  const currentPath = '/';

  const navigationGroups = [
    {
      labelKey: 'groupWork',
      label: t('groupWork'),
      items: [
        { labelKey: 'dashboard', label: t('dashboard'), href: '/', icon: LayoutDashboard },
        { labelKey: 'files', label: t('files'), href: '/files', icon: FolderOpen },
        { labelKey: 'clients', label: t('clients'), href: '/clients', icon: Users },
      ],
    },
    {
      labelKey: 'groupChecks',
      label: t('groupChecks'),
      items: [
        { labelKey: 'documents', label: t('documents'), href: '/documents', icon: FileText },
        { labelKey: 'authorisations', label: t('authorisations'), href: '/authorisations', icon: FileCheck },
      ],
    },
    {
      labelKey: 'groupTeam',
      label: t('groupTeam'),
      items: [
        { labelKey: 'team', label: t('team'), href: '/team', icon: UserCog },
        { labelKey: 'notifications', label: t('notifications'), href: '/notifications', icon: Bell },
      ],
    },
    {
      labelKey: 'groupAdmin',
      label: t('groupAdmin'),
      items: [
        { labelKey: 'settings', label: t('settings'), href: '/settings', icon: Settings },
        { labelKey: 'audit', label: t('audit'), href: '/audit', icon: ClipboardList },
      ],
    },
  ];

  return { isCollapsed, locale, currentPath, navigationGroups };
}

/**
 * Desktop Sidebar Component.
 */
export async function Sidebar() {
  const { isCollapsed, locale, currentPath, navigationGroups } = await getNavData();

  return (
    <nav
      className="hidden lg:block shrink-0 bg-sidebar text-sidebar-foreground transition-[width] duration-[var(--duration-base)] ease-[var(--ease-in-out)]"
      style={{
        width: isCollapsed ? '64px' : '248px',
      }}
      aria-label="Main navigation"
    >
      <SidebarContent
        isCollapsed={isCollapsed}
        locale={locale}
        currentPath={currentPath}
        navigationGroups={navigationGroups}
      />
    </nav>
  );
}

/**
 * Mobile Navigation Drawer.
 */
export async function MobileSidebar() {
  const { locale, currentPath, navigationGroups } = await getNavData();

  return (
    <div className="lg:hidden">
      <SidebarDrawer>
        <SidebarContent
          isCollapsed={false}
          locale={locale}
          currentPath={currentPath}
          navigationGroups={navigationGroups}
        />
      </SidebarDrawer>
    </div>
  );
}
