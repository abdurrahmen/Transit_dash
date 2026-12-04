-- =============================================================================
-- WARNING: DESTRUCTIVE SCRIPT FOR DEVELOPMENT ONLY!
-- This script completely drops and resets all application tables, views, and
-- functions in the public and private schemas for Transit DZ.
-- DO NOT RUN THIS IN PRODUCTION!
-- =============================================================================

-- Drop views
drop view if exists public.team_members cascade;

-- Drop RPC functions
drop function if exists public.get_my_context() cascade;
drop function if exists public.create_firm(text, text, text) cascade;
drop function if exists public.create_invitation(text[], text, integer) cascade;
drop function if exists public.revoke_invitation(uuid) cascade;
drop function if exists public.get_invitation_preview(text) cascade;
drop function if exists public.accept_invitation(text) cascade;
drop function if exists public.set_member_roles(uuid, text[]) cascade;
drop function if exists public.deactivate_member(uuid) cascade;
drop function if exists public.reactivate_member(uuid) cascade;
drop function if exists public.upsert_delegate(uuid, public.delegate_kind, public.delegate_task[], text, date, text, date, uuid) cascade;
drop function if exists public.cancel_delegate(uuid, date) cascade;

-- Drop tables
drop table if exists public.audit_log cascade;
drop table if exists public.notifications cascade;
drop table if exists public.business_rules cascade;
drop table if exists public.invitations cascade;
drop table if exists public.delegates cascade;
drop table if exists public.member_roles cascade;
drop table if exists public.memberships cascade;
drop table if exists public.role_permissions cascade;
drop table if exists public.permissions cascade;
drop table if exists public.roles cascade;
drop table if exists public.profiles cascade;
drop table if exists public.firms cascade;

-- Drop helper functions
drop function if exists private.can_see_file(uuid) cascade;
drop function if exists private.shares_firm(uuid) cascade;
drop function if exists private.can_sign() cascade;
drop function if exists private.membership_can_sign(uuid) cascade;
drop function if exists private.has_permission(text) cascade;
drop function if exists private.current_membership_id() cascade;
drop function if exists private.current_firm_id() cascade;
drop function if exists private.rule_default(text) cascade;
drop function if exists private.rule_value(text) cascade;
drop function if exists private.rule_int(text) cascade;
drop function if exists private.rule_bool(text) cascade;
drop function if exists private.rule_text(text) cascade;
drop function if exists private.rule_date(text) cascade;
drop function if exists private.seed_firm_defaults(uuid) cascade;
drop function if exists private.audit_row() cascade;
drop function if exists private.audit_log_immutable() cascade;
drop function if exists private.validate_business_rule() cascade;
drop function if exists private.handle_new_user() cascade;
drop function if exists private.set_updated_at() cascade;
drop function if exists private.norm(text) cascade;
drop function if exists private.today_dz() cascade;

-- Drop enums
drop type if exists public.notification_type cascade;
drop type if exists public.delegate_task cascade;
drop type if exists public.delegate_kind cascade;
drop type if exists public.invitation_status cascade;
drop type if exists public.membership_status cascade;
drop type if exists public.authorisation_status cascade;
drop type if exists public.document_scope cascade;
drop type if exists public.document_status cascade;
drop type if exists public.customs_channel cascade;
drop type if exists public.declaration_status cascade;
drop type if exists public.file_status cascade;
drop type if exists public.stage_key cascade;
