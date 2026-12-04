-- =============================================================================
-- 007_seed_reference.sql
-- Transit DZ — Seed Reference Roles, Permissions, and Matrix
-- Prerequisites: 000_extensions_schemas.sql, 001_types_helpers.sql, 002_firms_people.sql
-- Safe to run more than once.
-- =============================================================================

-- Seed Roles
insert into public.roles (key, sort) values
  ('owner', 1),
  ('chef_declarant', 2),
  ('declarant', 3),
  ('documentation_clerk', 4),
  ('port_agent', 5),
  ('accountant', 6)
on conflict (key) do update set sort = excluded.sort;

-- Seed Permissions (28 permissions)
insert into public.permissions (key, description) values
  ('firm.manage', 'Edit the firm details'),
  ('members.read', 'See the team list'),
  ('members.invite', 'Create and revoke invitations'),
  ('members.manage_roles', 'Change a member roles'),
  ('members.deactivate', 'Deactivate and reactivate members'),
  ('delegates.read', 'See the signing-authority register'),
  ('delegates.manage', 'Add, edit and cancel delegate records'),
  ('clients.read', 'See clients and their contacts'),
  ('clients.write', 'Create and edit clients and contacts'),
  ('clients.archive', 'Archive and restore clients'),
  ('files.read_all', 'See every file of the firm'),
  ('files.create', 'Create files'),
  ('files.update', 'Edit file details, containers and notes; record delivery order'),
  ('files.assign', 'Assign and reassign files'),
  ('files.change_stage', 'Move a file between stages; record customs channel'),
  ('files.close', 'Close a file'),
  ('files.cancel', 'Cancel a file'),
  ('documents.read', 'See and download documents'),
  ('documents.upload', 'Upload documents and new versions'),
  ('documents.verify', 'Verify or reject documents'),
  ('documents.delete', 'Delete documents'),
  ('authorisations.read', 'See ministry authorisations'),
  ('authorisations.write', 'Create and edit authorisations'),
  ('declarations.prepare', 'Prepare declaration data and mark it ready to lodge'),
  ('declarations.sign', 'Mark a declaration as lodged, subject to signing rules'),
  ('checklists.manage', 'Edit product families and required documents'),
  ('rules.manage', 'Edit business rules'),
  ('audit.read', 'Read the audit log')
on conflict (key) do update set description = excluded.description;

-- Seed Role Permissions Matrix (85 mappings)
insert into public.role_permissions (role_key, permission_key) values
  -- Owner: all 28 permissions
  ('owner', 'firm.manage'),
  ('owner', 'members.read'),
  ('owner', 'members.invite'),
  ('owner', 'members.manage_roles'),
  ('owner', 'members.deactivate'),
  ('owner', 'delegates.read'),
  ('owner', 'delegates.manage'),
  ('owner', 'clients.read'),
  ('owner', 'clients.write'),
  ('owner', 'clients.archive'),
  ('owner', 'files.read_all'),
  ('owner', 'files.create'),
  ('owner', 'files.update'),
  ('owner', 'files.assign'),
  ('owner', 'files.change_stage'),
  ('owner', 'files.close'),
  ('owner', 'files.cancel'),
  ('owner', 'documents.read'),
  ('owner', 'documents.upload'),
  ('owner', 'documents.verify'),
  ('owner', 'documents.delete'),
  ('owner', 'authorisations.read'),
  ('owner', 'authorisations.write'),
  ('owner', 'declarations.prepare'),
  ('owner', 'declarations.sign'),
  ('owner', 'checklists.manage'),
  ('owner', 'rules.manage'),
  ('owner', 'audit.read'),

  -- Chef Déclarant: 21 permissions
  ('chef_declarant', 'members.read'),
  ('chef_declarant', 'delegates.read'),
  ('chef_declarant', 'clients.read'),
  ('chef_declarant', 'clients.write'),
  ('chef_declarant', 'clients.archive'),
  ('chef_declarant', 'files.read_all'),
  ('chef_declarant', 'files.create'),
  ('chef_declarant', 'files.update'),
  ('chef_declarant', 'files.assign'),
  ('chef_declarant', 'files.change_stage'),
  ('chef_declarant', 'files.close'),
  ('chef_declarant', 'documents.read'),
  ('chef_declarant', 'documents.upload'),
  ('chef_declarant', 'documents.verify'),
  ('chef_declarant', 'documents.delete'),
  ('chef_declarant', 'authorisations.read'),
  ('chef_declarant', 'authorisations.write'),
  ('chef_declarant', 'declarations.prepare'),
  ('chef_declarant', 'declarations.sign'),
  ('chef_declarant', 'checklists.manage'),
  ('chef_declarant', 'audit.read'),

  -- Déclarant: 14 permissions
  ('declarant', 'members.read'),
  ('declarant', 'delegates.read'),
  ('declarant', 'clients.read'),
  ('declarant', 'clients.write'),
  ('declarant', 'files.create'),
  ('declarant', 'files.update'),
  ('declarant', 'files.change_stage'),
  ('declarant', 'documents.read'),
  ('declarant', 'documents.upload'),
  ('declarant', 'documents.verify'),
  ('declarant', 'authorisations.read'),
  ('declarant', 'authorisations.write'),
  ('declarant', 'declarations.prepare'),
  ('declarant', 'declarations.sign'),

  -- Documentation Clerk: 12 permissions
  ('documentation_clerk', 'members.read'),
  ('documentation_clerk', 'delegates.read'),
  ('documentation_clerk', 'clients.read'),
  ('documentation_clerk', 'clients.write'),
  ('documentation_clerk', 'files.read_all'),
  ('documentation_clerk', 'files.create'),
  ('documentation_clerk', 'files.update'),
  ('documentation_clerk', 'documents.read'),
  ('documentation_clerk', 'documents.upload'),
  ('documentation_clerk', 'documents.verify'),
  ('documentation_clerk', 'authorisations.read'),
  ('documentation_clerk', 'authorisations.write'),

  -- Port Agent: 6 permissions
  ('port_agent', 'members.read'),
  ('port_agent', 'delegates.read'),
  ('port_agent', 'clients.read'),
  ('port_agent', 'documents.read'),
  ('port_agent', 'documents.upload'),
  ('port_agent', 'authorisations.read'),

  -- Accountant: 4 permissions
  ('accountant', 'members.read'),
  ('accountant', 'delegates.read'),
  ('accountant', 'clients.read'),
  ('accountant', 'files.read_all')
on conflict (role_key, permission_key) do nothing;
