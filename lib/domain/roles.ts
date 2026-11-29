/**
 * Brokerage staff roles in Transit DZ.
 */
export const ROLES = [
  'owner',
  'chef_declarant',
  'declarant',
  'documentation_clerk',
  'port_agent',
  'accountant',
] as const;

export type RoleKey = (typeof ROLES)[number];

export const ROLE_OWNER = 'owner' as const;
export const ROLE_CHEF_DECLARANT = 'chef_declarant' as const;
export const ROLE_DECLARANT = 'declarant' as const;
export const ROLE_DOCUMENTATION_CLERK = 'documentation_clerk' as const;
export const ROLE_PORT_AGENT = 'port_agent' as const;
export const ROLE_ACCOUNTANT = 'accountant' as const;
