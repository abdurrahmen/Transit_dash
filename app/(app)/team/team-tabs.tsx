'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface TeamTabsProps {
  currentTab: string;
  showInvitations: boolean;
  showSigning: boolean;
}

export function TeamTabs({ currentTab, showInvitations, showSigning }: TeamTabsProps) {
  const router = useRouter();
  const t = useTranslations('team.tabs');

  return (
    <Tabs value={currentTab} onValueChange={(value) => router.push(`/team?tab=${value}`)}>
      <TabsList>
        <TabsTrigger value="members">{t('members')}</TabsTrigger>
        {showInvitations && <TabsTrigger value="invitations">{t('invitations')}</TabsTrigger>}
        {showSigning && <TabsTrigger value="signing">{t('signing')}</TabsTrigger>}
      </TabsList>
    </Tabs>
  );
}
