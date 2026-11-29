import React from 'react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { getContext, can } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';
import { NoPermission } from '@/components/ui/no-permission';
import { FirmForm } from './firm-form';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('settings');
  return { title: `${t('firmTab')} · Transit DZ` };
}

export default async function FirmSettingsPage() {
  const context = await getContext();

  if (!can(context, 'firm.manage') || !context?.firm?.id) {
    return <NoPermission />;
  }

  const firmId = context.firm.id;
  const supabase = await createClient();
  const { data: firm, error } = await supabase
    .from('firms')
    .select('id, name, address, city, phone, email, licence_reference, updated_at')
    .eq('id', firmId)
    .maybeSingle();

  if (error || !firm) {
    notFound();
  }

  return (
    <div>
      <FirmForm initialFirm={firm} />
    </div>
  );
}
