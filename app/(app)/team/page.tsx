import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { cookies } from 'next/headers';
import { resolveLocale } from '@/lib/i18n/locale';
import { AlertTriangle, ChevronRight } from 'lucide-react';
import { getContext, can } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';
import { DEFAULT_BUSINESS_RULES } from '@/lib/domain/rules';
import { PageHeader } from '@/components/ui/page-header';
import { StatusBadge } from '@/components/ui/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { NoPermission } from '@/components/ui/no-permission';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { formatDate, todayDz, addDays, daysBetween } from '@/lib/format/dates';
import { formatPhone } from '@/lib/format/phones';
import { TeamTabs } from './team-tabs';
import { TeamFilters } from './team-filters';
import { InviteDialog } from './invite-dialog';
import { DelegateDialog } from './delegate-dialog';
import { RevokeInviteButton, CancelDelegateButton, MarkNotifiedButton } from './team-actions-client';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('team');
  return { title: t('title') };
}

type Tab = 'members' | 'invitations' | 'signing';

interface TeamPageProps {
  searchParams: Promise<{ tab?: string; q?: string; role?: string; status?: string }>;
}

function norm(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export default async function TeamPage({ searchParams }: TeamPageProps) {
  const params = await searchParams;
  const tab: Tab =
    params.tab === 'invitations' || params.tab === 'signing' ? params.tab : 'members';

  const context = await getContext();
  if (!can(context, 'members.read') && !can(context, 'delegates.read')) {
    return <NoPermissionView />;
  }

  const cookieStore = await cookies();
  const locale = resolveLocale(cookieStore.get('locale')?.value);

  const t = await getTranslations('team');
  const supabase = await createClient();

  const { data: membersData } = await supabase
    .from('team_members')
    .select('id, user_id, full_name, email, phone, status, role_keys, can_sign, joined_at')
    .order('full_name', { ascending: true });
  const allMembers = membersData ?? [];

  const q = params.q ? norm(params.q) : '';
  const members = allMembers.filter((m) => {
    if (q && !norm(`${m.full_name} ${m.email}`).includes(q)) return false;
    if (params.role && !m.role_keys.includes(params.role)) return false;
    if (params.status && m.status !== params.status) return false;
    return true;
  });

  const canInvite = can(context, 'members.invite');
  const canReadDelegates = can(context, 'delegates.read');
  const canManageDelegates = can(context, 'delegates.manage');

  const invitations =
    canInvite && tab === 'invitations'
      ? (
          await supabase
            .from('invitations')
            .select('id, email, role_keys, status, expires_at, created_at')
            .order('created_at', { ascending: false })
        ).data ?? []
      : [];

  const delegates = canReadDelegates
    ? (
        await supabase
          .from('delegates')
          .select('id, membership_id, kind, tasks, customs_reference, declared_on, cancelled_on, customs_notified_on, notes')
          .order('declared_on', { ascending: false })
      ).data ?? []
    : [];

  const { data: noticeRule } = await supabase
    .from('business_rules')
    .select('value')
    .eq('key', 'delegate_notice_days')
    .maybeSingle();
  const noticeDays =
    typeof noticeRule?.value === 'number'
      ? noticeRule.value
      : DEFAULT_BUSINESS_RULES.delegate_notice_days;

  const today = todayDz();
  const memberName = new Map(allMembers.map((m) => [m.id, m.full_name]));
  const memberOptions = allMembers
    .filter((m) => m.status === 'active')
    .map((m) => ({ id: m.id, name: m.full_name }));

  const pendingNotices = delegates
    .filter((d) => d.cancelled_on && !d.customs_notified_on)
    .map((d) => ({
      id: d.id,
      name: memberName.get(d.membership_id) ?? '—',
      daysLeft: daysBetween(today, addDays(d.cancelled_on as string, noticeDays)),
    }));

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          <>
            {canInvite && <InviteDialog />}
            {canManageDelegates && memberOptions.length > 0 && (
              <DelegateDialog members={memberOptions} />
            )}
          </>
        }
      />

      {canManageDelegates && pendingNotices.length > 0 && (
        <Alert variant="destructive">
          <AlertTriangle className="size-4" />
          <AlertTitle>{t('noticeTitle')}</AlertTitle>
          <AlertDescription>
            <ul className="space-y-1">
              {pendingNotices.map((n) => (
                <li key={n.id}>
                  {n.daysLeft >= 0
                    ? t('noticeCountdown', { name: n.name, days: n.daysLeft })
                    : t('noticeOverdue', { name: n.name, days: -n.daysLeft })}
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <TeamTabs currentTab={tab} showInvitations={canInvite} showSigning={canReadDelegates} />

      {tab === 'members' && (
        <div className="space-y-4">
          <TeamFilters />
          {members.length === 0 ? (
            <EmptyState title={t('empty.members')} />
          ) : (
            <div className="rounded-lg border border-border bg-card overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('columns.name')}</TableHead>
                    <TableHead>{t('columns.roles')}</TableHead>
                    <TableHead>{t('columns.status')}</TableHead>
                    <TableHead>{t('columns.canSign')}</TableHead>
                    <TableHead className="w-12">
                      <span className="sr-only">{t('columns.actions')}</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {members.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell>
                        <Link href={`/team/${m.id}`} className="font-medium text-foreground hover:underline">
                          {m.full_name}
                        </Link>
                        <span className="block text-xs text-muted-foreground" dir="ltr">
                          {m.email}
                          {m.phone ? ` · ${formatPhone(m.phone)}` : ''}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {m.role_keys.map((role) => (
                            <Badge key={role} variant="secondary">
                              {t(`roles.${role}`)}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusBadge variant={m.status === 'active' ? 'success' : 'neutral'} dot>
                          {t(`status.${m.status}`)}
                        </StatusBadge>
                      </TableCell>
                      <TableCell>
                        <StatusBadge variant={m.can_sign ? 'teal' : 'neutral'}>
                          {m.can_sign ? t('delegates.canSign') : t('delegates.cannotSign')}
                        </StatusBadge>
                      </TableCell>
                      <TableCell className="text-end">
                        <Button asChild variant="ghost" size="icon-sm">
                          <Link href={`/team/${m.id}`} aria-label={m.full_name}>
                            <ChevronRight className="size-4 rtl:-scale-x-100" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      )}

      {tab === 'invitations' &&
        (!canInvite ? (
          <NoPermissionView />
        ) : invitations.length === 0 ? (
          <EmptyState title={t('empty.invitations')} />
        ) : (
          <div className="rounded-lg border border-border bg-card overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('columns.email')}</TableHead>
                  <TableHead>{t('columns.roles')}</TableHead>
                  <TableHead>{t('columns.invitedOn')}</TableHead>
                  <TableHead>{t('columns.expiresOn')}</TableHead>
                  <TableHead>{t('columns.status')}</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">{t('columns.actions')}</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invitations.map((inv) => {
                  const expired = inv.status === 'pending' && inv.expires_at.slice(0, 10) < today;
                  const status = expired ? 'expired' : inv.status;
                  return (
                    <TableRow key={inv.id}>
                      <TableCell dir={inv.email ? 'ltr' : undefined} className="text-start">
                        {inv.email ?? <span className="text-muted-foreground">{t('publicLink')}</span>}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {inv.role_keys.map((role) => (
                            <Badge key={role} variant="secondary">
                              {t(`roles.${role}`)}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(inv.created_at, 'short', locale)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(inv.expires_at, 'short', locale)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          variant={
                            status === 'accepted' ? 'success' : status === 'pending' ? 'warning' : 'neutral'
                          }
                        >
                          {t(`status.${status}`)}
                        </StatusBadge>
                      </TableCell>
                      <TableCell className="text-end">
                        {status === 'pending' && <RevokeInviteButton id={inv.id} />}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        ))}

      {tab === 'signing' &&
        (!canReadDelegates ? (
          <NoPermissionView />
        ) : delegates.length === 0 ? (
          <EmptyState
            title={t('empty.signing')}
            description={t('delegates.decreeNote')}
            action={
              canManageDelegates && memberOptions.length > 0 ? (
                <DelegateDialog members={memberOptions} />
              ) : undefined
            }
          />
        ) : (
          <div className="rounded-lg border border-border bg-card overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('columns.name')}</TableHead>
                  <TableHead>{t('columns.kind')}</TableHead>
                  <TableHead>{t('columns.tasks')}</TableHead>
                  <TableHead>{t('columns.customsRef')}</TableHead>
                  <TableHead>{t('columns.declaredOn')}</TableHead>
                  <TableHead>{t('columns.status')}</TableHead>
                  <TableHead className="w-24">
                    <span className="sr-only">{t('columns.actions')}</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {delegates.map((d) => {
                  const cancelled = d.cancelled_on !== null;
                  return (
                    <TableRow key={d.id}>
                      <TableCell className="font-medium">
                        {memberName.get(d.membership_id) ?? '—'}
                        {d.notes && <span className="block text-xs text-muted-foreground">{d.notes}</span>}
                      </TableCell>
                      <TableCell>
                        <Badge variant={d.kind === 'licence_holder' ? 'default' : 'outline'}>
                          {t(`delegates.${d.kind}`)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <ul className="space-y-0.5 text-xs">
                          {d.tasks.map((task) => (
                            <li key={task}>{t(`delegates.tasks.${task}`)}</li>
                          ))}
                        </ul>
                      </TableCell>
                      <TableCell className="font-mono text-xs" dir="ltr">
                        {d.customs_reference}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(d.declared_on, 'short', locale)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge variant={cancelled ? 'destructive' : 'success'} dot>
                          {cancelled
                            ? t('delegates.cancelledOn', {
                                date: formatDate(d.cancelled_on as string, 'short', locale),
                              })
                            : t('delegates.active')}
                        </StatusBadge>
                        {d.customs_notified_on && (
                          <span className="block text-xs text-muted-foreground mt-1">
                            {t('columns.notifiedOn')} {formatDate(d.customs_notified_on, 'short', locale)}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-end">
                        {canManageDelegates && (
                          <div className="flex items-center justify-end gap-1">
                            {!cancelled && <CancelDelegateButton id={d.id} />}
                            {cancelled && !d.customs_notified_on && <MarkNotifiedButton delegate={d} />}
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        ))}
    </div>
  );
}

async function NoPermissionView() {
  const t = await getTranslations('states');
  return (
    <NoPermission
      title={t('noPermissionTitle')}
      description={t('noPermissionDesc')}
      backLabel={t('backToDashboard')}
    />
  );
}
