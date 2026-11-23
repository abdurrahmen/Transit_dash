import Link from 'next/link';
import { ScrollArea } from '@/components/ui/scroll-area';

/**
 * SidebarContent Component
 * 
 * Shared sidebar content used in both desktop static sidebar and mobile drawer.
 * - Navigation groups: Work, Checks, Team, Admin with overline labels
 * - Active items styled with --sidebar-active and 3px teal start border
 * - Supports collapsed state (icon-only mode)
 * 
 * Requirements: 11.2, 11.4, 11.5, 11.6, 11.7, 11.8
 */

interface NavItem {
  labelKey: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  labelKey: string;
  label: string;
  items: NavItem[];
}

interface SidebarContentProps {
  isCollapsed?: boolean;
  locale: string;
  currentPath: string;
  navigationGroups: NavGroup[];
}

export function SidebarContent({ 
  isCollapsed = false, 
  locale,
  currentPath, 
  navigationGroups 
}: SidebarContentProps) {
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Sidebar Header - Placeholder logo and firm name */}
      <div className="flex h-14 items-center border-b border-sidebar-border px-4">
        {!isCollapsed && (
          <div className="flex items-center gap-3">
            {/* Placeholder logo - will be replaced with actual logo */}
            <div className="flex size-8 items-center justify-center rounded bg-teal text-sm font-semibold text-background">
              TD
            </div>
            <span className="text-sm font-semibold">Transit Express</span>
          </div>
        )}
        {isCollapsed && (
          <div className="flex size-8 items-center justify-center rounded bg-teal text-sm font-semibold text-background">
            TD
          </div>
        )}
      </div>

      {/* Navigation Groups with ScrollArea */}
      <ScrollArea className="flex-1 px-3 py-4">
        <div className="space-y-6">
          {navigationGroups.map((group) => (
            <div key={group.labelKey}>
              {/* Group overline label - hidden when collapsed */}
              {!isCollapsed && (
                <div 
                  className="mb-2 px-3 text-xs font-medium uppercase tracking-wider text-sidebar-muted"
                  style={{
                    // Only apply uppercase and tracking to French locale
                    textTransform: locale === 'ar' ? 'none' : 'uppercase',
                    letterSpacing: locale === 'ar' ? 'normal' : '0.05em',
                  }}
                >
                  {group.label}
                </div>
              )}
              
              {/* Navigation items */}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const isActive = currentPath === item.href;
                  const Icon = item.icon;
                  
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`
                        flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors
                        hover:bg-sidebar-accent hover:text-sidebar-accent-foreground
                        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar
                        ${isActive ? 'bg-sidebar-active text-sidebar-active-foreground border-s-[3px] border-s-teal' : ''}
                        ${isCollapsed ? 'justify-center' : ''}
                      `}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <Icon className="size-5 shrink-0" />
                      {!isCollapsed && <span>{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>

      {/* Sidebar Footer - User profile placeholder */}
      <div className="border-t border-sidebar-border p-4">
        {!isCollapsed && (
          <div className="flex items-center gap-3">
            <div className="flex size-8 items-center justify-center rounded-full bg-sidebar-accent text-xs font-medium">
              AB
            </div>
            <div className="flex-1 text-sm">
              <div className="font-medium">Ahmed Benali</div>
              <div className="text-xs text-sidebar-muted">admin@example.dz</div>
            </div>
          </div>
        )}
        {isCollapsed && (
          <div className="flex size-8 items-center justify-center rounded-full bg-sidebar-accent text-xs font-medium">
            AB
          </div>
        )}
      </div>
    </div>
  );
}
