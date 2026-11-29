import React from 'react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { ProfileForm } from './profile-form';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('settings');
  return { title: `${t('profileTab')} · Transit DZ` };
}

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    notFound();
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, email, full_name, phone, locale')
    .eq('id', user.id)
    .maybeSingle();

  if (!profile) {
    notFound();
  }

  return (
    <div>
      <ProfileForm
        initialProfile={{
          email: profile.email || user.email || '',
          full_name: profile.full_name || '',
          phone: profile.phone || null,
          locale: profile.locale || 'fr',
        }}
      />
    </div>
  );
}
