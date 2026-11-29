import type { PermissionKey } from '@/lib/domain/permissions';
import type { Database } from '@/types/database';

export type DelegateKind = Database['public']['Enums']['delegate_kind'];
export type DelegateTask = Database['public']['Enums']['delegate_task'];

export interface DelegateContext {
  id: string;
  kind: DelegateKind;
  tasks: DelegateTask[];
  customs_reference: string;
  declared_on: string;
  cancelled_on: string | null;
  customs_notified_on: string | null;
}

export interface AppUserContext {
  user: {
    id: string;
    email: string;
  };
  profile: {
    id: string;
    full_name: string;
    email: string;
    phone: string | null;
    locale: 'fr' | 'ar';
  };
  firm: {
    id: string;
    name: string;
  } | null;
  membership: {
    id: string;
    status: 'active' | 'deactivated';
  } | null;
  roles: string[];
  permissions: PermissionKey[];
  can_sign: boolean;
  delegate: DelegateContext | null;
  deactivated: boolean;
}
