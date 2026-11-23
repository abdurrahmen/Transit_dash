import * as React from 'react';
import { Sidebar, MobileSidebar } from './sidebar';
import { Topbar } from './topbar';
import { SkipLink } from './skip-link';

interface AppShellProps {
  children: React.ReactNode;
}

/**
 * AppShell Layout Component
 * 
 * Composes the primary application shell structure:
 * - SkipLink for keyboard accessibility
 * - Desktop Sidebar / Mobile Drawer
 * - Topbar with breadcrumbs, language switch, theme menu
 * - Main content area with landmark
 */
export async function AppShell({ children }: AppShellProps) {
  return (
    <div className="relative flex min-h-screen w-full bg-background text-foreground">
      <SkipLink />
      <Sidebar />
      <div className="flex flex-1 flex-col min-w-0">
        <Topbar mobileMenu={<MobileSidebar />} />
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 p-4 lg:p-6 outline-none"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
