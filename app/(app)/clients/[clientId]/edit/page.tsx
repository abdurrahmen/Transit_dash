import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { getContext, can } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';
import { NoPermission } from '@/components/ui/no-permission';
import { PageHeader } from '@/components/ui/page-header';
import { ClientForm } from '../../client-form';

interface ClientEditPageProps {
  params: Promise<{
    clientId: string;
  }>;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('clients.form');
  return { title: `${t('titleEdit')} · Transit DZ` };
}

export default async function ClientEditPage(props: ClientEditPageProps) {
  const context = await getContext();
  if (!can(context, 'clients.write') || !context?.firm?.id) {
    return <NoPermission />;
  }

  const params = await props.params;
  const clientId = params.clientId;
  const firmId = context.firm.id;

  const supabase = await createClient();
  const { data: client, error } = await supabase
    .from('clients')
    .select(
      'id, name, legal_form, trade_register_no, nif, nis, tax_article, address, city, wilaya, phone, email, bank_name, notes, updated_at',
    )
    .eq('id', clientId)
    .eq('firm_id', firmId)
    .maybeSingle();

  if (error || !client) {
    notFound();
  }

  const t = await getTranslations('clients.form');

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('titleEdit')}
        description={client.name}
      />
      <ClientForm initialData={client} />
    </div>
  );
}
