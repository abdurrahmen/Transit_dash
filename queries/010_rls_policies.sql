-- =============================================================================
-- 010_rls_policies.sql
-- Transit DZ — Row-Level Security (RLS) Policies
-- Prerequisites: 000-008.sql
-- Safe to run more than once.
-- =============================================================================

-- 1. Firms
drop policy if exists firms_select on public.firms;
create policy firms_select on public.firms
  for select
  to authenticated
  using (id = (select private.current_firm_id()));

drop policy if exists firms_update on public.firms;
create policy firms_update on public.firms
  for update
  to authenticated
  using (id = (select private.current_firm_id()) and (select private.has_permission('firm.manage')))
  with check (id = (select private.current_firm_id()) and (select private.has_permission('firm.manage')));

-- 2. Profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select
  to authenticated
  using (id = auth.uid() or (select private.shares_firm(id)));

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- 3. Roles (Reference table)
drop policy if exists roles_select on public.roles;
create policy roles_select on public.roles
  for select
  to authenticated
  using (true);

-- 4. Permissions (Reference table)
drop policy if exists permissions_select on public.permissions;
create policy permissions_select on public.permissions
  for select
  to authenticated
  using (true);

-- 5. Role Permissions (Reference table)
drop policy if exists role_permissions_select on public.role_permissions;
create policy role_permissions_select on public.role_permissions
  for select
  to authenticated
  using (true);

-- 6. Memberships
drop policy if exists memberships_select on public.memberships;
create policy memberships_select on public.memberships
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or (
      firm_id = (select private.current_firm_id())
      and (select private.has_permission('members.read'))
    )
  );

-- 7. Member Roles
drop policy if exists member_roles_select on public.member_roles;
create policy member_roles_select on public.member_roles
  for select
  to authenticated
  using (
    membership_id = (select private.current_membership_id())
    or (
      firm_id = (select private.current_firm_id())
      and (select private.has_permission('members.read'))
    )
  );

-- 8. Delegates
drop policy if exists delegates_select on public.delegates;
create policy delegates_select on public.delegates
  for select
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('delegates.read'))
  );

-- 9. Invitations
drop policy if exists invitations_select on public.invitations;
create policy invitations_select on public.invitations
  for select
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('members.invite'))
  );

-- 10. Business Rules
drop policy if exists business_rules_select on public.business_rules;
create policy business_rules_select on public.business_rules
  for select
  to authenticated
  using (firm_id = (select private.current_firm_id()));

drop policy if exists business_rules_update on public.business_rules;
create policy business_rules_update on public.business_rules
  for update
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('rules.manage'))
  )
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('rules.manage'))
  );

-- 11. Notifications
drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications
  for select
  to authenticated
  using (user_id = auth.uid());

-- 12. Audit Log
drop policy if exists audit_log_select on public.audit_log;
create policy audit_log_select on public.audit_log
  for select
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('audit.read'))
  );

-- 13. Clients
drop policy if exists clients_select on public.clients;
create policy clients_select on public.clients
  for select
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('clients.read'))
  );

drop policy if exists clients_insert on public.clients;
create policy clients_insert on public.clients
  for insert
  to authenticated
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('clients.write'))
  );

drop policy if exists clients_update on public.clients;
create policy clients_update on public.clients
  for update
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('clients.write'))
  )
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('clients.write'))
  );

-- 14. Client Contacts
drop policy if exists client_contacts_select on public.client_contacts;
create policy client_contacts_select on public.client_contacts
  for select
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('clients.read'))
  );

drop policy if exists client_contacts_insert on public.client_contacts;
create policy client_contacts_insert on public.client_contacts
  for insert
  to authenticated
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('clients.write'))
  );

drop policy if exists client_contacts_update on public.client_contacts;
create policy client_contacts_update on public.client_contacts
  for update
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('clients.write'))
  )
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('clients.write'))
  );

drop policy if exists client_contacts_delete on public.client_contacts;
create policy client_contacts_delete on public.client_contacts
  for delete
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('clients.write'))
  );

-- 15. Product Families
drop policy if exists product_families_select on public.product_families;
create policy product_families_select on public.product_families
  for select
  to authenticated
  using (firm_id = (select private.current_firm_id()));

drop policy if exists product_families_insert on public.product_families;
create policy product_families_insert on public.product_families
  for insert
  to authenticated
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('checklists.manage'))
  );

drop policy if exists product_families_update on public.product_families;
create policy product_families_update on public.product_families
  for update
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('checklists.manage'))
  )
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('checklists.manage'))
  );

drop policy if exists product_families_delete on public.product_families;
create policy product_families_delete on public.product_families
  for delete
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('checklists.manage'))
  );

-- 16. Document Types
drop policy if exists document_types_select on public.document_types;
create policy document_types_select on public.document_types
  for select
  to authenticated
  using (firm_id = (select private.current_firm_id()));

drop policy if exists document_types_insert on public.document_types;
create policy document_types_insert on public.document_types
  for insert
  to authenticated
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('checklists.manage'))
  );

drop policy if exists document_types_update on public.document_types;
create policy document_types_update on public.document_types
  for update
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('checklists.manage'))
  )
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('checklists.manage'))
  );

drop policy if exists document_types_delete on public.document_types;
create policy document_types_delete on public.document_types
  for delete
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('checklists.manage'))
  );

-- 17. Product Family Documents
drop policy if exists product_family_docs_select on public.product_family_documents;
create policy product_family_docs_select on public.product_family_documents
  for select
  to authenticated
  using (
    exists (
      select 1 from public.product_families pf
      where pf.id = product_family_id
        and pf.firm_id = (select private.current_firm_id())
    )
  );

drop policy if exists product_family_docs_insert on public.product_family_documents;
create policy product_family_docs_insert on public.product_family_documents
  for insert
  to authenticated
  with check (
    (select private.has_permission('checklists.manage'))
    and exists (
      select 1 from public.product_families pf
      where pf.id = product_family_id
        and pf.firm_id = (select private.current_firm_id())
    )
  );

drop policy if exists product_family_docs_update on public.product_family_documents;
create policy product_family_docs_update on public.product_family_documents
  for update
  to authenticated
  using (
    (select private.has_permission('checklists.manage'))
    and exists (
      select 1 from public.product_families pf
      where pf.id = product_family_id
        and pf.firm_id = (select private.current_firm_id())
    )
  )
  with check (
    (select private.has_permission('checklists.manage'))
    and exists (
      select 1 from public.product_families pf
      where pf.id = product_family_id
        and pf.firm_id = (select private.current_firm_id())
    )
  );

drop policy if exists product_family_docs_delete on public.product_family_documents;
create policy product_family_docs_delete on public.product_family_documents
  for delete
  to authenticated
  using (
    (select private.has_permission('checklists.manage'))
    and exists (
      select 1 from public.product_families pf
      where pf.id = product_family_id
        and pf.firm_id = (select private.current_firm_id())
    )
  );

-- 15. Shipping Files
drop policy if exists shipping_files_select on public.shipping_files;
create policy shipping_files_select on public.shipping_files
  for select
  to authenticated
  using (
    (select private.can_see_file(id))
  );

drop policy if exists shipping_files_update on public.shipping_files;
create policy shipping_files_update on public.shipping_files
  for update
  to authenticated
  using (
    (select private.can_see_file(id))
    and (select private.has_permission('files.update'))
    and status = 'open'
  )
  with check (
    (select private.can_see_file(id))
    and (select private.has_permission('files.update'))
    and status = 'open'
  );

-- 16. File Containers
drop policy if exists file_containers_select on public.file_containers;
create policy file_containers_select on public.file_containers
  for select
  to authenticated
  using (
    (select private.can_see_file(file_id))
  );

drop policy if exists file_containers_insert on public.file_containers;
create policy file_containers_insert on public.file_containers
  for insert
  to authenticated
  with check (
    (select private.can_see_file(file_id))
    and (select private.has_permission('files.update'))
    and exists (
      select 1 from public.shipping_files sf
      where sf.id = file_id
        and sf.status = 'open'
    )
  );

drop policy if exists file_containers_update on public.file_containers;
create policy file_containers_update on public.file_containers
  for update
  to authenticated
  using (
    (select private.can_see_file(file_id))
    and (select private.has_permission('files.update'))
    and exists (
      select 1 from public.shipping_files sf
      where sf.id = file_id
        and sf.status = 'open'
    )
  )
  with check (
    (select private.can_see_file(file_id))
    and (select private.has_permission('files.update'))
    and exists (
      select 1 from public.shipping_files sf
      where sf.id = file_id
        and sf.status = 'open'
    )
  );

drop policy if exists file_containers_delete on public.file_containers;
create policy file_containers_delete on public.file_containers
  for delete
  to authenticated
  using (
    (select private.can_see_file(file_id))
    and (select private.has_permission('files.update'))
    and exists (
      select 1 from public.shipping_files sf
      where sf.id = file_id
        and sf.status = 'open'
    )
  );

-- 17. File Stage History
drop policy if exists file_stage_history_select on public.file_stage_history;
create policy file_stage_history_select on public.file_stage_history
  for select
  to authenticated
  using (
    (select private.can_see_file(file_id))
  );

-- 18. File Notes
drop policy if exists file_notes_select on public.file_notes;
create policy file_notes_select on public.file_notes
  for select
  to authenticated
  using (
    (select private.can_see_file(file_id))
  );

drop policy if exists file_notes_insert on public.file_notes;
create policy file_notes_insert on public.file_notes
  for insert
  to authenticated
  with check (
    (select private.can_see_file(file_id))
    and (select private.has_permission('files.update'))
    and created_by = auth.uid()
    and exists (
      select 1 from public.shipping_files sf
      where sf.id = file_id
        and sf.status = 'open'
    )
  );

-- 19. Documents
drop policy if exists documents_select on public.documents;
create policy documents_select on public.documents
  for select
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and deleted_at is null
    and (select private.has_permission('documents.read'))
    and (
      (file_id is not null and (select private.can_see_file(file_id)))
      or
      (file_id is null and (select private.has_permission('clients.read')))
    )
  );

-- 20. Document Versions
drop policy if exists document_versions_select on public.document_versions;
create policy document_versions_select on public.document_versions
  for select
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('documents.read'))
    and exists (
      select 1 from public.documents d
      where d.id = document_id
        and d.firm_id = (select private.current_firm_id())
        and d.deleted_at is null
        and (
          (d.file_id is not null and (select private.can_see_file(d.file_id)))
          or
          (d.file_id is null and (select private.has_permission('clients.read')))
        )
    )
  );

-- 21. Authorisations
drop policy if exists authorisations_select on public.authorisations;
create policy authorisations_select on public.authorisations
  for select
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('authorisations.read'))
    and (
      (file_id is not null and (select private.can_see_file(file_id)))
      or
      (file_id is null and (select private.has_permission('clients.read')))
    )
  );

drop policy if exists authorisations_insert on public.authorisations;
create policy authorisations_insert on public.authorisations
  for insert
  to authenticated
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('authorisations.write'))
    and (
      (file_id is not null and (select private.can_see_file(file_id)))
      or
      (file_id is null and (select private.has_permission('clients.read')))
    )
  );

drop policy if exists authorisations_update on public.authorisations;
create policy authorisations_update on public.authorisations
  for update
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('authorisations.write'))
    and (
      (file_id is not null and (select private.can_see_file(file_id)))
      or
      (file_id is null and (select private.has_permission('clients.read')))
    )
  )
  with check (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('authorisations.write'))
    and (
      (file_id is not null and (select private.can_see_file(file_id)))
      or
      (file_id is null and (select private.has_permission('clients.read')))
    )
  );

drop policy if exists authorisations_delete on public.authorisations;
create policy authorisations_delete on public.authorisations
  for delete
  to authenticated
  using (
    firm_id = (select private.current_firm_id())
    and (select private.has_permission('authorisations.write'))
    and (
      (file_id is not null and (select private.can_see_file(file_id)))
      or
      (file_id is null and (select private.has_permission('clients.read')))
    )
  );


