import React from 'react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { getContext, can } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';
import { NoPermission } from '@/components/ui/no-permission';
import { PageHeader } from '@/components/ui/page-header';
import { RulesForm, type RuleMeta } from './rules-form';
import {
  DEFAULT_BUSINESS_RULES,
  type BusinessRules,
  type BusinessRuleKey,
} from '@/lib/domain/rules';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('rules');
  return { title: `${t('title')} · Transit DZ` };
}

export default async function RulesSettingsPage() {
  const context = await getContext();
  if (!can(context, 'rules.manage') || !context?.firm?.id) {
    return <NoPermission />;
  }

  const firmId = context.firm.id;
  const supabase = await createClient();

  const { data: dbRules } = await supabase
    .from('business_rules')
    .select(
      'key, value, updated_at, updated_by, profiles:updated_by(full_name)',
    )
    .eq('firm_id', firmId);

  const rules: BusinessRules = { ...DEFAULT_BUSINESS_RULES };
  const rulesMeta: Record<string, RuleMeta> = {};

  if (dbRules) {
    for (const row of dbRules) {
      const k = row.key as BusinessRuleKey;
      if (k in rules) {
        // row.value is Json (boolean, number, string)
        let parsedVal = row.value;
        if (typeof parsedVal === 'string' && (k.endsWith('_days') || k === 'file_number_prefix')) {
          try {
            parsedVal = JSON.parse(parsedVal);
          } catch {
            // keep as is
          }
        }
        (rules as unknown as Record<string, unknown>)[k] = parsedVal;

        const profileObj = Array.isArray(row.profiles)
          ? row.profiles[0]
          : row.profiles;

        rulesMeta[k] = {
          updatedAt: row.updated_at,
          updatedByName: profileObj?.full_name || null,
        };
      }
    }
  }

  const t = await getTranslations('rules');

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('description')}
      />
      <RulesForm initialRules={rules} rulesMeta={rulesMeta} />
    </div>
  );
}
