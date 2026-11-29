import React from 'react';
import { redirect } from 'next/navigation';
import { getContext } from '@/lib/auth/context';
import { AppShell } from '@/components/layout/app-shell';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const context = await getContext();

  if (!context?.membership || context.membership.status !== 'active') {
    redirect('/onboarding');
  }

  return <AppShell context={context}>{children}</AppShell>;
}
