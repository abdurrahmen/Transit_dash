import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { cookies } from 'next/headers';
import { resolveLocale } from '@/lib/i18n/locale';
import { ArrowLeft, FileText, CheckCircle2, XCircle } from 'lucide-react';
import { getContext, can } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';
import { StatusBadge } from '@/components/ui/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { NoPermission } from '@/components/ui/no-permission';
import { formatDate } from '@/lib/format/dates';
import { formatPhone } from '@/lib/format/phones';
import type { RoleKey } from '@/lib/domain/roles';
import { MemberDetailClient } from './member-detail-client';

interface MemberPageProps {
  params: Promise<{ memberId: string }>;
}

export async function generateMetadata({ params }: MemberPageProps): Promise<Metadata> {
  const { memberId } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from('team_members')
    .select('full_name')
    .eq('id', memberId)
    .maybeSingle();

  return {
    title: data?.full_name ? `${data.full_name} · Transit DZ` : 'Membre · Transit DZ',
  };
}

export default async function MemberPage({ params }: MemberPageProps) {
  const { memberId } = await params;
  const context = await getContext();

  if (!can(context, 'members.read')) {
    return (
      <div className="p-6">
        <NoPermission />
      </div>
    );
  }

  const cookieStore = await cookies();
  const locale = resolveLocale(cookieStore.get('locale')?.value);
  const t = await getTranslations('team');
  const tStatus = await getTranslations('team.status');
  const tTasks = await getTranslations('team.delegates.tasks');
  const supabase = await createClient();

  const { data: member, error: memberError } = await supabase
    .from('team_members')
    .select('id, user_id, full_name, email, phone, status, role_keys, can_sign, joined_at, deactivated_at')
    .eq('id', memberId)
    .maybeSingle();

  if (memberError || !member) {
    notFound();
  }

  const { data: delegate } = await supabase
    .from('delegates')
    .select('id, kind, tasks, customs_reference, declared_on, cancelled_on, customs_notified_on, notes')
    .eq('membership_id', memberId)
    .maybeSingle();

  const canManageRoles = can(context, 'members.manage_roles');
  const canDeactivate = can(context, 'members.deactivate') && context?.membership?.id !== member.id;

  const initials = member.full_name
    ? member.full_name
        .split(' ')
        .map((n: string) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  return (
    <div className="space-y-6 p-6">
      {/* Back button */}
      <div>
        <Button variant="ghost" size="sm" asChild className="gap-2">
          <Link href="/team">
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
            {t('member.back')}
          </Link>
        </Button>
      </div>

      {/* Member Header Card */}
      <div className="flex flex-col gap-4 rounded-lg border bg-card p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary">
            {initials}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{member.full_name}</h1>
              <StatusBadge variant={member.status === 'active' ? 'success' : 'neutral'} dot>
                {tStatus(member.status as 'active' | 'deactivated')}
              </StatusBadge>
              {member.can_sign && (
                <StatusBadge variant="teal" dot>
                  {t('delegates.canSign')}
                </StatusBadge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {member.email}
              {member.phone && ` · ${formatPhone(member.phone)}`}
            </p>
            <p className="text-xs text-muted-foreground">
              {t('member.joinedOn', { date: formatDate(member.joined_at, locale) })}
              {member.deactivated_at &&
                ` · ${t('member.deactivatedOn', { date: formatDate(member.deactivated_at, locale) })}`}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column: Roles & Access (2 cols) */}
        <div className="lg:col-span-2">
          <MemberDetailClient
            membershipId={member.id}
            initialRoles={(member.role_keys || []) as RoleKey[]}
            canManageRoles={canManageRoles}
            canDeactivate={canDeactivate}
            status={member.status as 'active' | 'deactivated'}
          />
        </div>

        {/* Right Column: Signing Authority & Assigned Files (1 col) */}
        <div className="space-y-6">
          {/* Signing Authority Card */}
          <div className="rounded-lg border bg-card p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold tracking-tight">
              {t('member.signingTitle')}
            </h2>

            {delegate ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">
                    {delegate.kind === 'licence_holder'
                      ? t('delegates.licence_holder')
                      : t('delegates.delegate')}
                  </span>
                  {delegate.cancelled_on ? (
                    <Badge variant="destructive">
                      {t('delegates.cancelledOn', {
                        date: formatDate(delegate.cancelled_on, locale),
                      })}
                    </Badge>
                  ) : (
                    <StatusBadge variant="success" dot>
                      {t('delegates.active')}
                    </StatusBadge>
                  )}
                </div>

                <div className="space-y-2 rounded-md border p-3 text-sm">
                  <div>
                    <span className="text-xs text-muted-foreground">{t('delegates.refLabel')}</span>
                    <p className="font-mono text-xs">{delegate.customs_reference}</p>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground">{t('delegates.declaredLabel')}</span>
                    <p>{formatDate(delegate.declared_on, locale)}</p>
                  </div>
                </div>

                {delegate.tasks && delegate.tasks.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-medium text-muted-foreground">
                      {t('delegates.tasksLabel')}
                    </p>
                    <ul className="space-y-1.5 text-xs">
                      {delegate.tasks.map((task: string) => (
                        <li key={task} className="flex items-center gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                          <span>{tTasks(task as 'sign_declarations' | 'present_goods' | 'other_formalities')}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <XCircle className="h-4 w-4" />
                  <span>{t('member.signingNone')}</span>
                </div>
                {can(context, 'delegates.manage') && (
                  <Button variant="outline" size="sm" asChild className="w-full">
                    <Link href="/team?tab=signing">
                      {t('delegates.addDelegate')}
                    </Link>
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Assigned Files Card */}
          <div className="rounded-lg border bg-card p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold tracking-tight">
              {t('member.filesTitle')}
            </h2>
            <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-6 text-center">
              <FileText className="mb-2 h-8 w-8 text-muted-foreground/50" />
              <p className="text-xs text-muted-foreground">{t('member.filesSoon')}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
