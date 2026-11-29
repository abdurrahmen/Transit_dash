/**
 * Business rule keys and defaults.
 * These rules are configurable per firm in the database and never hardcoded in logic.
 */
export interface BusinessRules {
  declaration_window_days: number;
  temporary_storage_days: number;
  removal_after_release_days: number;
  deadline_warning_days: number;
  authorisation_warning_days: number;
  delegate_notice_days: number;
  bad_required_before_declaration: boolean;
  bad_required_from: string;
  undeclared_may_prepare: boolean;
  file_number_prefix: string;
}

export const DEFAULT_BUSINESS_RULES: BusinessRules = {
  declaration_window_days: 21,
  temporary_storage_days: 21,
  removal_after_release_days: 15,
  deadline_warning_days: 3,
  authorisation_warning_days: 15,
  delegate_notice_days: 8,
  bad_required_before_declaration: true,
  bad_required_from: '2026-09-21',
  undeclared_may_prepare: true,
  file_number_prefix: 'DT',
};

export type BusinessRuleKey = keyof BusinessRules;

export function isBadRequired(
  badRequiredRule: boolean,
  badFromDate: string | null | undefined,
  lodgingDate: string
): boolean {
  if (!badRequiredRule) return false;
  if (!badFromDate) return true;
  return lodgingDate >= badFromDate;
}
