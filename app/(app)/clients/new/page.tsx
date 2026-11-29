import React from 'react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { getContext, can } from '@/lib/auth/context';
import { NoPermission } from '@/components/ui/no-permission';
import { PageHeader } from '@/components/ui/page-header';
import { ClientForm } from '../client-form';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('clients.form');
  return { title: `${t('titleNew')} · Transit DZ` };
}

export default async function NewClientPage() {
  const context = await getContext();

  if (!can(context, 'clients.write')) {
    return <NoPermission />;
  }

  const t = await getTranslations('clients.form');

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('titleNew')}
        description={t('identitySection')}
      />
      <ClientForm />
    </div>
  );
}
