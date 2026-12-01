import React, { Suspense } from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { cookies } from 'next/headers';
import { resolveLocale } from '@/lib/i18n/locale';
import { getContext, can } from '@/lib/auth/context';
import { formatDate, todayDz } from '@/lib/format/dates';
import { Button } from '@/components/ui/button';
import { FilePlus, UserPlus, Users } from 'lucide-react';
import { DASHBOARD_WIDGETS } from '@/lib/domain/dashboard';
import { WidgetSkeleton } from '@/components/dashboard/widget-card';
import { WidgetErrorBoundary } from '@/components/dashboard/widget-error-boundary';

import { SigningAuthorityWidget } from '@/components/dashboard/signing-authority-widget';
import { MyFilesWidget } from '@/components/dashboard/my-files-widget';
import { MyDeclarationsWidget } from '@/components/dashboard/my-declarations-widget';
import { DeadlinesAtRiskWidget } from '@/components/dashboard/deadlines-at-risk-widget';
import { DocumentsQueueWidget } from '@/components/dashboard/documents-queue-widget';
import { AuthorisationsWidget } from '@/components/dashboard/authorisations-widget';
import { AttentionFilesWidget } from '@/components/dashboard/attention-files-widget';
import { TeamWorkloadWidget } from '@/components/dashboard/team-workload-widget';
import { FilesByStageWidget } from '@/components/dashboard/files-by-stage-widget';
import { RecentlyClosedWidget } from '@/components/dashboard/recently-closed-widget';

const WIDGET_COMPONENTS: Record<string, React.ComponentType> = {
  signing_authority: SigningAuthorityWidget,
  my_files: MyFilesWidget,
  my_declarations: MyDeclarationsWidget,
  deadlines_at_risk: DeadlinesAtRiskWidget,
  documents_queue: DocumentsQueueWidget,
  authorisations: AuthorisationsWidget,
  attention_files: AttentionFilesWidget,
  team_workload: TeamWorkloadWidget,
  files_by_stage: FilesByStageWidget,
  recently_closed: RecentlyClosedWidget,
};

export default async function DashboardPage() {
  const context = await getContext();
  const cookieStore = await cookies();
  const locale = resolveLocale(cookieStore.get('locale')?.value);

  const t = await getTranslations('dashboard');
  const firstName = context?.profile?.full_name?.split(' ')[0] || 'User';
  const todayFormatted = formatDate(todayDz(), 'long', locale);

  // Filter widgets by permissions (never by role name)
  const visibleWidgets = DASHBOARD_WIDGETS.filter((w) => {
    if (!w.needs) return true;
    if (Array.isArray(w.needs)) {
      return w.needs.some((perm) => can(context, perm));
    }
    return can(context, w.needs);
  });

  return (
    <div className="space-y-6">
      {/* Top Greeting and Date */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-border">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {t('greeting', { name: firstName })}
          </h1>
          <p className="text-sm text-muted-foreground capitalize">{todayFormatted}</p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {can(context, 'files.create') && (
            <Button asChild size="sm">
              <Link href="/files/new" className="flex items-center gap-2">
                <FilePlus className="size-4" />
                <span>{t('newFile')}</span>
              </Link>
            </Button>
          )}

          {can(context, 'clients.write') && (
            <Button asChild variant="outline" size="sm">
              <Link href="/clients/new" className="flex items-center gap-2">
                <Users className="size-4" />
                <span>{t('newClient')}</span>
              </Link>
            </Button>
          )}

          {can(context, 'members.invite') && (
            <Button asChild variant="outline" size="sm">
              <Link href="/team?tab=invitations" className="flex items-center gap-2">
                <UserPlus className="size-4" />
                <span>{t('inviteMember')}</span>
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Role-gated widgets grid rendered strictly in registry order */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {visibleWidgets.map((w) => {
          const Component = WIDGET_COMPONENTS[w.id];
          if (!Component) return null;
          const isWide = w.size === 'wide';

          return (
            <WidgetErrorBoundary key={w.id} isWide={isWide}>
              <Suspense fallback={<WidgetSkeleton isWide={isWide} />}>
                <Component />
              </Suspense>
            </WidgetErrorBoundary>
          );
        })}
      </div>
    </div>
  );
}
