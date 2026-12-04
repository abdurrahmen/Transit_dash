'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  FolderOpen, 
  Users, 
  FileText, 
  FileCheck, 
  UserCog, 
  Settings, 
  ClipboardList,
  Loader2,
  Calculator,
} from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Logo } from '@/components/ui/logo';
import { SidebarToggle } from './sidebar-toggle';
import { APP_NAME } from '@/lib/domain/brand';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

const NAV_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  files: FolderOpen,
  clients: Users,
  calculator: Calculator,
  documents: FileText,
  authorisations: FileCheck,
  team: UserCog,
  settings: Settings,
  audit: ClipboardList,
};

export interface NavItem {
  labelKey: string;
  label: string;
  href: string;
  icon?: React.ComponentType<{ className?: string }>;
}

export interface NavGroup {
  labelKey: string;
  label: string;
  items: NavItem[];
}

interface SidebarContentProps {
  isCollapsed?: boolean;
  locale: string;
  navigationGroups: NavGroup[];
  firmName?: string;
  user?: {
    name: string;
    email: string;
  };
}

export function SidebarContent({
  isCollapsed = false,
  locale,
  navigationGroups,
  firmName,
  user,
}: SidebarContentProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [pendingNav, setPendingNav] = React.useState<{
    href: string;
    fromPathname: string;
  } | null>(null);
  const pendingHref =
    pendingNav && pendingNav.fromPathname === pathname ? pendingNav.href : null;

  const userName = user?.name || 'User';
  const userEmail = user?.email || '';
  const initials = userName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'U';

  const isRTL = locale === 'ar';
  const dir = isRTL ? 'rtl' : 'ltr';

  return (
    <div
      dir={dir}
      style={{ direction: dir }}
      className="flex h-full flex-col bg-sidebar text-sidebar-foreground"
    >
      {/* Sidebar Header */}
      <div
        dir={dir}
        style={{ direction: dir }}
        className="flex h-14 items-center justify-between border-b border-sidebar-border px-4"
      >
        <div className="flex items-center gap-3 overflow-hidden">
          <Logo className="size-7 shrink-0" showText={false} />
          {!isCollapsed && (
            <div className="flex flex-col overflow-hidden text-start">
              <span className="font-semibold text-sm truncate text-sidebar-foreground">
                {firmName || APP_NAME}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Groups */}
      <ScrollArea dir={dir} style={{ direction: dir }} className="flex-1 px-3 py-4">
        <div dir={dir} style={{ direction: dir }} className="space-y-6">
          {navigationGroups.map((group) => (
            <div key={group.labelKey} dir={dir} style={{ direction: dir }}>
              {!isCollapsed && (
                <div
                  className="mb-2 px-3 text-xs font-semibold text-sidebar-muted text-start"
                  dir={dir}
                  style={{
                    direction: dir,
                    textTransform: locale === 'ar' ? 'none' : 'uppercase',
                    letterSpacing: locale === 'ar' ? 'normal' : '0.05em',
                  }}
                >
                  {group.label}
                </div>
              )}

              <div className="space-y-1" dir={dir} style={{ direction: dir }}>
                {group.items.map((item) => {
                  const isActive =
                    item.href === '/dashboard'
                      ? pathname === '/dashboard' || pathname === '/'
                      : pathname === item.href || pathname.startsWith(item.href + '/');
                  const isPending = pendingHref === item.href && !isActive;
                  const Icon = item.icon || NAV_ICONS[item.labelKey] || LayoutDashboard;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      prefetch={true}
                      onMouseEnter={() => router.prefetch(item.href)}
                      onTouchStart={() => router.prefetch(item.href)}
                      onClick={() => {
                        if (!isActive) {
                          setPendingNav({ href: item.href, fromPathname: pathname });
                        }
                      }}
                      dir={dir}
                      style={{ direction: dir }}
                      className={cn(
                        'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors text-start',
                        'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar',
                        isActive
                          ? 'bg-sidebar-active text-sidebar-active-foreground border-s-[3px] border-s-teal'
                          : 'text-sidebar-foreground/80',
                        isPending && 'opacity-80 bg-sidebar-accent/50',
                        isCollapsed && 'justify-center px-2'
                      )}
                      aria-current={isActive ? 'page' : undefined}
                      title={isCollapsed ? item.label : undefined}
                    >
                      {isPending ? (
                        <Loader2 className="size-5 shrink-0 animate-spin text-teal" />
                      ) : (
                        <Icon className="size-5 shrink-0" />
                      )}
                      {!isCollapsed && (
                        <span className="truncate flex-1 text-start" dir={dir} style={{ direction: dir }}>
                          {item.label}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>

      {/* Sidebar Footer */}
      <div
        dir={dir}
        style={{ direction: dir }}
        className="border-t border-sidebar-border p-3 flex items-center justify-between"
      >
        {!isCollapsed && (
          <div className="flex items-center gap-2.5 min-w-0" dir={dir} style={{ direction: dir }}>
            <Avatar size="sm">
              <AvatarFallback className="bg-sidebar-accent text-sidebar-accent-foreground text-xs font-medium">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 text-xs text-start" dir={dir} style={{ direction: dir }}>
              <div className="font-medium text-sidebar-foreground truncate">{userName}</div>
              {userEmail && (
                <div className="text-sidebar-muted truncate">{userEmail}</div>
              )}
            </div>
          </div>
        )}
        <div className={cn(isCollapsed && 'w-full flex justify-center')}>
          <SidebarToggle isCollapsed={isCollapsed} />
        </div>
      </div>
    </div>
  );
}
