import React from 'react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { getContext } from '@/lib/auth/context';
import { PageHeader } from '@/components/ui/page-header';
import { DutyCalculator } from '@/components/calculator/duty-calculator';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('calculator');
  return { title: `${t('title')} · Transit DZ` };
}

export default async function CalculatorPage() {
  const context = await getContext();
  const t = await getTranslations('calculator');

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
      />
      <DutyCalculator firmName={context?.firm?.name} />
    </div>
  );
}
