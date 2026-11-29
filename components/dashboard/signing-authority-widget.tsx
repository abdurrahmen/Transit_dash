import * as React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { UserCheck, AlertTriangle } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getContext, can } from '@/lib/auth/context';
import { StatusBadge } from '@/components/ui/status-badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { WidgetCard } from './widget-card';

export async function SigningAuthorityWidget() {
  const context = await getContext();
  const tTeam = await getTranslations('team');
  const tWidget = await getTranslations('dashboard.widgets.signing_authority');

  const supabase = await createClient();

  const { data } = await supabase
    .from('delegates')
    .select('id, membership_id, kind, tasks, customs_reference, declared_on, cancelled_on, customs_notified_on, notes');

  const delegates = data || [];
  const signersCount = delegates.filter(
    (d) => d.cancelled_on === null && (d.tasks as string[]).includes('sign_declarations')
  ).length;

  const unnotifiedCancellations = delegates.filter(
    (d) => d.cancelled_on !== null && d.customs_notified_on === null
  );

  return (
    <WidgetCard
      title={tWidget('title')}
      icon={<UserCheck className="size-5 text-primary" />}
      headerAction={
        <StatusBadge variant={signersCount > 0 ? 'success' : 'destructive'} dot>
          {signersCount > 0 ? tTeam('delegates.canSign') : tTeam('delegates.cannotSign')}
        </StatusBadge>
      }
      viewAllHref="/team?tab=signing"
      viewAllLabel={tTeam('tabs.signing')}
    >
      <div className="space-y-4">
        <p className="text-xs text-muted-foreground">
          {tWidget('activeSigners', { count: signersCount })}
        </p>

        {signersCount === 0 ? (
          <div className="rounded-lg bg-warning-subtle/50 border border-warning-subtle p-3 space-y-2">
            <p className="text-xs text-warning-subtle-foreground leading-relaxed">
              {tWidget('noSignersDesc')}
            </p>
            {can(context, 'delegates.manage') && (
              <Button asChild size="sm" variant="outline" className="w-full text-xs">
                <Link href="/team?tab=signing">{tWidget('declareSigner')}</Link>
              </Button>
            )}
          </div>
        ) : (
          unnotifiedCancellations.length > 0 && (
            <Alert variant="destructive" className="py-2.5">
              <AlertTriangle className="size-4" />
              <AlertTitle className="text-xs font-semibold">
                {tWidget('noticeWarning')}
              </AlertTitle>
              <AlertDescription className="text-xs">
                {tWidget('pendingNotices', { count: unnotifiedCancellations.length })}
              </AlertDescription>
            </Alert>
          )
        )}
      </div>
    </WidgetCard>
  );
}
