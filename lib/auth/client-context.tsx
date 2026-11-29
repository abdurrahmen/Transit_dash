'use client';

import React, { createContext, useContext, useMemo } from 'react';
import type { AppUserContext } from './types';
import type { PermissionKey } from '@/lib/domain/permissions';

const UserContextContext = createContext<AppUserContext | null>(null);

export function UserContextProvider({
  context,
  children,
}: {
  context: AppUserContext | null;
  children: React.ReactNode;
}) {
  return (
    <UserContextContext.Provider value={context}>
      {children}
    </UserContextContext.Provider>
  );
}

export function useUserContext(): AppUserContext | null {
  return useContext(UserContextContext);
}

export function useCan(permission: PermissionKey): boolean {
  const ctx = useContext(UserContextContext);
  return useMemo(() => {
    if (!ctx || !ctx.permissions) return false;
    return ctx.permissions.includes(permission);
  }, [ctx, permission]);
}

export function Can({
  permission,
  children,
  fallback = null,
}: {
  permission: PermissionKey;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const allowed = useCan(permission);
  if (!allowed) return <>{fallback}</>;
  return <>{children}</>;
}
