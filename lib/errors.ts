/**
 * Database and RPC error code mapping.
 * Translates PostgreSQL exception codes (P0001 / 42501 / P0002) into i18n keys.
 */

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export const RPC_ERROR_CODES = [
  'forbidden',
  'not_found',
  'no_roles',
  'last_owner',
  'already_member',
  'invitation_invalid',
  'invitation_email_mismatch',
  'delegate_exists',
  'invalid_rule_value',
  'invalid_rule_key',
  'assignee_not_member',
  'file_not_open',
  'stage_backwards_needs_note',
  'declaration_not_lodged',
  'declaration_not_ready',
  'checklist_incomplete',
  'reason_required',
  'bad_required',
  'cannot_sign',
  'declaration_no_invalid',
  'lodged_on_invalid',
  'file_not_closable',
  'invalid_storage_path',
  'not_current_version',
] as const;

export type RpcErrorCode = (typeof RPC_ERROR_CODES)[number];

export function getErrorMessageKey(error: unknown): string {
  if (!error) return 'errors.generic';

  if (typeof error === 'object' && error !== null) {
    const err = error as { code?: string; message?: string };
    
    // Check 42501 permission denied
    if (err.code === '42501' || err.message === 'forbidden') {
      return 'errors.rpc.forbidden';
    }

    // Check P0002 not found
    if (err.code === 'P0002' || err.message === 'not_found') {
      return 'errors.rpc.not_found';
    }

    // Check P0001 known messages
    if (err.message && RPC_ERROR_CODES.includes(err.message as RpcErrorCode)) {
      return `errors.rpc.${err.message}`;
    }
  }

  return 'errors.generic';
}
