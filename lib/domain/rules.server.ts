import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import {
  DEFAULT_BUSINESS_RULES,
  type BusinessRules,
  type BusinessRuleKey,
} from './rules';

export const getRules = cache(async (): Promise<BusinessRules> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('business_rules')
    .select('key, value');

  if (error || !data) {
    return { ...DEFAULT_BUSINESS_RULES };
  }

  const rules: BusinessRules = { ...DEFAULT_BUSINESS_RULES };
  for (const row of data) {
    const key = row.key as BusinessRuleKey;
    if (key in rules) {
      let val = row.value;
      if (typeof val === 'string' && (key.endsWith('_days') || key === 'file_number_prefix')) {
        try {
          val = JSON.parse(val);
        } catch {
          // ignore
        }
      }
      (rules as unknown as Record<string, unknown>)[key] = val;
    }
  }
  return rules;
});

export { DEFAULT_BUSINESS_RULES, type BusinessRules, type BusinessRuleKey };
