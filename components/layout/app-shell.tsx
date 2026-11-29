import * as React from 'react';
import { Sidebar, MobileSidebar } from './sidebar';
import { Topbar } from './topbar';
import { SkipLink } from './skip-link';
import { UserContextProvider } from '@/lib/auth/client-context';
import type { AppUserContext } from '@/lib/auth/types';

interface AppShellProps {
  children: React.ReactNode;
  context?: AppUserContext | null;
}

/**
 * AppShell Layout Component
 * 
 * Composes the primary application shell structure:
 * - SkipLink for keyboard accessibility
 * - Desktop Sidebar / Mobile Drawer with permissions filtering
 * - Topbar with breadcrumbs, language switch, theme menu, user profile menu
 * - Main content area with landmark
 */
export async function AppShell({ children, context }: AppShellProps) {
  return (
    <UserContextProvider context={context || null}>
      <div className="relative flex min-h-screen w-full bg-background text-foreground">
        <SkipLink />
        <Sidebar context={context} />
        <div className="flex flex-1 flex-col min-w-0">
          <Topbar mobileMenu={<MobileSidebar context={context} />} context={context} />
          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 p-4 lg:p-6 outline-none"
          >
            {children}
          </main>
        </div>
      </div>
    </UserContextProvider>
  );
}
