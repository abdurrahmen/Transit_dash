# Transit DZ — SQL Migrations

This directory contains idempotent SQL files for managing the database schema in Supabase.
All migrations must be run manually by the developer in the Supabase SQL Editor.

## Execution Order

Run the following files in numeric order, or copy the bundled single migration file `queries/_all.sql`:

1. `000_extensions_schemas.sql` — Initializes `extensions` (`pg_trgm`, `unaccent`) and `private` schema with grants.
2. `001_types_helpers.sql` — Defines enums (`stage_key`, `file_status`, `declaration_status`, `customs_channel`, `membership_status`, `delegate_task`, etc.) and basic helpers (`private.today_dz()`, `private.norm()`, `private.set_updated_at()`).
3. `002_firms_people.sql` — Core tenant tables (`firms`, `profiles`, `roles`, `permissions`, `role_permissions`, `memberships`, `member_roles`, `delegates`, `invitations`) with RLS and grants.
4. `003_clients_checklists.sql` — `clients`, `client_contacts`, `product_families`, `document_types`, `product_family_documents`.
5. `004_files.sql` — `shipping_files`, `file_containers`, `file_stage_history`, `file_notes`, `file_counters`.
6. `006_rules_notifications_audit.sql` — `business_rules`, `notifications`, and immutable `audit_log` tables with indexes.
7. `007_seed_reference.sql` — Seeds 6 roles, 28 permissions, and the 85-row role-permissions matrix.
8. `008_helpers.sql` — Private security definer helpers (`current_firm_id()`, `has_permission()`, `can_see_file()`, `membership_can_sign()`, `can_sign()`, `shares_firm()`, rule accessors).
9. `009_triggers.sql` — Timestamps, rule validation, search text triggers for clients and files, audit trail logger, auth profile synchronization.
10. `010_rls_policies.sql` — Row-level security policies for all tables including clients, checklists, and files.
11. `011_views.sql` — `public.team_members`, `public.file_deadlines`, and `public.file_list` views with `security_invoker = true`.
12. `012a_functions_context_firm.sql` — RPC functions for caller context, firm creation, and member invitation management.
13. `012b_functions_team_delegates.sql` — RPC functions for role assignment, deactivation, and delegate signing authority register.
14. `005_documents_authorisations.sql` — `documents`, `document_versions`, and `authorisations` tables.
15. `013_functions_files.sql` — RPC functions for files (`create_file`, `change_stage`, `assign_files`, `record_delivery_order`, `record_channel_result`, `close_file`, `cancel_file`).
16. `014_functions_documents_misc.sql` — RPC functions for document versioning, verification, rejection, and download logging (`register_document_version`, `verify_document`, `reject_document`, `delete_document`, `log_access`).
17. `015_storage.sql` — Private `documents` storage bucket setup and storage RLS policies.
18. `090_demo_seed.sql` — (Optional) Realistic Algerian customs brokerage demo seed data (6 clients, 7 contacts, 13 files spanning all 9 stages and 3 channels, 10 containers, 4 authorisations, 4 notes) idempotently attached to the primary firm.
19. `098_verify.sql` — Read-only verification suite asserting RLS enforcement, table privileges, reference matrix integrity, anon restrictions, storage configuration, and views.

## Verification: What You Should See Afterwards

Execute `queries/098_verify.sql` in the Supabase SQL editor to run the verification suite. Expected results:
1. **RLS Enabled**: `0 rows` without RLS in `public`.
2. **Policy Enforcement**: Exactly `1 row` (`file_counters`) with RLS but no policies (accessed only via SECURITY DEFINER functions).
3. **Table Privileges**: Exactly `1 row` (`file_counters`) that authenticated users cannot directly SELECT.
4. **Reference Matrix**:
   - `roles_count`: `6`
   - `permissions_count`: `28`
   - `role_permissions_count`: `85`
5. **Anon Access**: Exactly `1 row` (`get_invitation_preview`) callable by `anon`.
6. **Storage**: `documents` bucket exists with `public = false` and 20MB limit.
7. **Views**: 4 views with `security_invoker = true` (`file_checklist`, `file_deadlines`, `file_list`, `team_members`).

## Bundling All Files

To regenerate `queries/_all.sql`:
```bash
pnpm sql:bundle
```

## Development Reset

In local/staging environments, you can wipe and recreate the database using:
- `queries/dev/reset.sql` (Deletes all tables, views, and functions)
