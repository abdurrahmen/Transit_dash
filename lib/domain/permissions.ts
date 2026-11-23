/**
 * System permission keys (28 keys).
 * Permissions gate actions and widgets. Never branch on role names in code.
 */
export const PERMISSIONS = [
  'firm.manage',
  'members.read',
  'members.invite',
  'members.manage_roles',
  'members.deactivate',
  'delegates.read',
  'delegates.manage',
  'clients.read',
  'clients.write',
  'clients.archive',
  'files.read_all',
  'files.create',
  'files.update',
  'files.assign',
  'files.change_stage',
  'files.close',
  'files.cancel',
  'documents.read',
  'documents.upload',
  'documents.verify',
  'documents.delete',
  'authorisations.read',
  'authorisations.write',
  'declarations.prepare',
  'declarations.sign',
  'checklists.manage',
  'rules.manage',
  'audit.read',
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number];
