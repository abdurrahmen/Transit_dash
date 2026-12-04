import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import type { AppUserContext } from './types';
import type { PermissionKey } from '@/lib/domain/permissions';

async function fetchContext(): Promise<AppUserContext | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_my_context');

  if (error) {
    throw new Error(`Failed to load user context: ${error.message}`);
  }

  if (!data) {
    return null;
  }

  const context = data as unknown as AppUserContext;

  if (!context.deactivated && context.membership?.status !== 'active') {
    return null;
  }

  return context;
}

export const getContext = cache(fetchContext);

export function can(ctx: AppUserContext | null, permission: PermissionKey): boolean {
  if (!ctx || !ctx.permissions) return false;
  return ctx.permissions.includes(permission);
}
