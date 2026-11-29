import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import type { AppUserContext } from './types';
import type { PermissionKey } from '@/lib/domain/permissions';

export const getContext = cache(async (): Promise<AppUserContext | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_my_context');

  if (error || !data) {
    return null;
  }

  return data as unknown as AppUserContext;
});

export function can(ctx: AppUserContext | null, permission: PermissionKey): boolean {
  if (!ctx || !ctx.permissions) return false;
  return ctx.permissions.includes(permission);
}
