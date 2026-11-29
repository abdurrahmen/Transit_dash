import React from 'react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { getContext, can } from '@/lib/auth/context';
import { PageHeader } from '@/components/ui/page-header';
import { SettingsNav } from './settings-nav';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('settings');
  return { title: t('title') };
}

export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const context = await getContext();
  const t = await getTranslations('settings');
  const canManageFirm = can(context, 'firm.manage');
  const canManageChecklists = can(context, 'checklists.manage');
  const canManageRules = can(context, 'rules.manage');

  return (
    <div className="space-y-6 p-6">
      <PageHeader title={t('title')} />
      <SettingsNav
        canManageFirm={canManageFirm}
        canManageChecklists={canManageChecklists}
        canManageRules={canManageRules}
      />
      <div>{children}</div>
    </div>
  );
}
