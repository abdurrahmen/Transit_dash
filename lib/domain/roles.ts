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
