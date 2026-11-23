/**
 * Business rule keys and defaults.
 * These rules are configurable per firm in the database and never hardcoded in logic.
 */
export const DEFAULT_BUSINESS_RULES = {
  declaration_deadline_days: 21,
  removal_deadline_days: 15,
  temporary_storage_days: 21,
  warning_window_days: 3,
  undeclared_may_prepare: true,
  bad_required_active: true,
  bad_required_from: '2026-09-21',
} as const;

export type BusinessRuleKey = keyof typeof DEFAULT_BUSINESS_RULES;
