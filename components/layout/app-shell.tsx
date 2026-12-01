import * as React from 'react';
import { Sidebar, MobileSidebar } from './sidebar';
import { Topbar } from './topbar';
import { SkipLink } from './skip-link';
import { Skeleton } from '@/components/ui/skeleton';
import { UserContextProvider } from '@/lib/auth/client-context';
import type { AppUserContext } from '@/lib/auth/types';

interface AppShellProps {
  children: React.ReactNode;
  context?: AppUserContext | null;
}

function TopbarSkeleton() {
  return (
    <header
      className="flex h-14 items-center justify-between border-b border-border bg-card px-4"
      aria-hidden="true"
    >
      <div className="flex items-center gap-2">
        <Skeleton className="h-5 w-32" />
      </div>
      <div className="flex items-center gap-2">
        <Skeleton className="h-8 w-28 rounded-md" />
        <Skeleton className="size-8 rounded-md" />
        <Skeleton className="h-8 w-16 rounded-md" />
        <Skeleton className="size-8 rounded-full" />
      </div>
    </header>
  );
}

/**
 * AppShell Layout Component
 *
 * Composes the primary application shell structure:
 * - SkipLink for keyboard accessibility
 * - Desktop Sidebar / Mobile Drawer with permissions filtering
 * - Topbar inside Suspense so page rendering never blocks on Topbar queries
 * - Main content area with landmark
 */
export async function AppShell({ children, context }: AppShellProps) {
  return (
    <UserContextProvider context={context || null}>
      <div className="relative flex min-h-screen w-full bg-background text-foreground">
        <SkipLink />
        <Sidebar context={context} />
        <div className="flex flex-1 flex-col min-w-0">
          <React.Suspense fallback={<TopbarSkeleton />}>
            <Topbar mobileMenu={<MobileSidebar context={context} />} context={context} />
          </React.Suspense>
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
