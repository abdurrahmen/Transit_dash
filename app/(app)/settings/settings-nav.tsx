'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { User, Building2, ListChecks, Sliders } from 'lucide-react';

interface SettingsNavProps {
  canManageFirm: boolean;
  canManageChecklists: boolean;
  canManageRules: boolean;
}

export function SettingsNav({
  canManageFirm,
  canManageChecklists,
  canManageRules,
}: SettingsNavProps) {
  const pathname = usePathname();
  const t = useTranslations('settings');

  const links = [
    {
      href: '/settings/profile',
      label: t('profileTab'),
      icon: User,
      active: pathname === '/settings/profile',
    },
    ...(canManageFirm
      ? [
          {
            href: '/settings/firm',
            label: t('firmTab'),
            icon: Building2,
            active: pathname === '/settings/firm',
          },
        ]
      : []),
    ...(canManageChecklists
      ? [
          {
            href: '/settings/checklists',
            label: t('checklistsTab'),
            icon: ListChecks,
            active: pathname.startsWith('/settings/checklists'),
          },
        ]
      : []),
    ...(canManageRules
      ? [
          {
            href: '/settings/rules',
            label: t('rulesTab'),
            icon: Sliders,
            active: pathname.startsWith('/settings/rules'),
          },
        ]
      : []),
  ];

  return (
    <nav className="flex items-center gap-2 border-b pb-4" aria-label={t('nav')}>
      {links.map((link) => {
        const Icon = link.icon;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              'inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
              link.active
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            <Icon className="h-4 w-4" />
            <span>{link.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
