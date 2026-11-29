import * as React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ShieldCheck, Clock, AlertTriangle, AlertCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getContext } from '@/lib/auth/context';
import { formatDate } from '@/lib/format/dates';
import { evaluateAuthorisationExpiry } from '@/lib/deadlines';
import { WidgetCard } from './widget-card';

export async function AuthorisationsWidget() {
  const t = await getTranslations('dashboard.widgets.authorisations');
  const context = await getContext();
  const firmId = context?.firm?.id;

  const supabase = await createClient();

  // 1. Fetch warning days rule
  const { data: ruleData } = await supabase
    .from('business_rules')
    .select('value')
    .eq('firm_id', firmId || '')
    .eq('key', 'authorisation_warning_days')
    .maybeSingle();

  const warningDays = typeof ruleData?.value === 'number' ? ruleData.value : 15;

  // 2. Fetch all firm authorisations
  const { data: authRows } = await supabase
    .from('authorisations')
    .select(`
      id,
      kind,
      issuing_body,
      reference,
      status,
      expires_on,
      file_id,
      client_id,
      client:clients(name),
      file:shipping_files(number)
    `)
    .eq('firm_id', firmId || '')
    .order('expires_on', { ascending: true, nullsFirst: false });

  let todoCount = 0;
  let expiringSoonCount = 0;
  let expiredCount = 0;

  interface NextAuthItem {
    id: string;
    kind: string;
    issuingBody: string | null;
    reference: string | null;
    target: string;
    expiresOn: string;
    daysLeft: number;
    severity: 'overdue' | 'soon' | 'ok';
    href: string;
  }

  const upcomingList: NextAuthItem[] = [];

  (authRows || []).forEach((row) => {
    const clientObj = Array.isArray(row.client) ? row.client[0] : row.client;
    const fileObj = Array.isArray(row.file) ? row.file[0] : row.file;
    const target = fileObj?.number || clientObj?.name || '—';
    const href = row.file_id ? `/files/${row.file_id}?tab=authorisations` : `/clients/${row.client_id}?tab=documents`;

    if (row.status === 'to_request' || row.status === 'requested') {
      todoCount++;
    } else if (row.status === 'obtained' && row.expires_on) {
      const evaluation = evaluateAuthorisationExpiry(row.expires_on, warningDays);
      if (evaluation.isExpired) {
        expiredCount++;
      } else if (evaluation.isExpiringSoon) {
        expiringSoonCount++;
      }

      upcomingList.push({
        id: row.id,
        kind: row.kind,
        issuingBody: row.issuing_body,
        reference: row.reference,
        target,
        expiresOn: row.expires_on,
        daysLeft: evaluation.daysLeft,
        severity: evaluation.severity,
        href,
      });
    }
  });

  const nextFive = upcomingList.slice(0, 5);
  const total = todoCount + expiringSoonCount + expiredCount;

  return (
    <WidgetCard
      title={t('title')}
      icon={<ShieldCheck className="size-5 text-primary" />}
      viewAllHref="/authorisations"
      viewAllLabel={t('viewAll')}
    >
      {total === 0 && nextFive.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">{t('empty')}</p>
      ) : (
        <div className="space-y-4">
          {/* Counters row */}
          <div className="grid grid-cols-3 gap-2">
            <Link
              href="/authorisations?tab=todo"
              className="flex flex-col p-2.5 rounded-lg border border-border/60 hover:border-primary/50 hover:bg-muted/40 transition-colors group"
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                <span>{t('todo')}</span>
                <Clock className="size-3 text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
              <div className="text-xl font-bold font-mono text-foreground">{todoCount}</div>
            </Link>

            <Link
              href="/authorisations?tab=expiring"
              className="flex flex-col p-2.5 rounded-lg border border-border/60 hover:border-warning/50 hover:bg-muted/40 transition-colors group"
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                <span>{t('expiringSoon')}</span>
                <AlertTriangle className="size-3 text-warning" />
              </div>
              <div className="text-xl font-bold font-mono text-foreground">{expiringSoonCount}</div>
            </Link>

            <Link
              href="/authorisations?status=obtained"
              className="flex flex-col p-2.5 rounded-lg border border-border/60 hover:border-destructive/50 hover:bg-muted/40 transition-colors group"
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                <span>{t('expired')}</span>
                <AlertCircle className="size-3 text-destructive" />
              </div>
              <div className="text-xl font-bold font-mono text-foreground">{expiredCount}</div>
            </Link>
          </div>

          {/* Next 5 authorisations by date */}
          {nextFive.length > 0 && (
            <div className="pt-2 border-t border-border/50">
              <div className="text-xs font-semibold text-muted-foreground mb-2">
                {t('nextExpiring')}
              </div>
              <ul className="space-y-1.5 divide-y divide-border/30">
                {nextFive.map((auth) => (
                  <li key={auth.id} className="pt-1.5 first:pt-0">
                    <Link
                      href={auth.href}
                      className="flex items-center justify-between text-xs hover:text-primary transition-colors group"
                    >
                      <div className="truncate pe-2">
                        <span className="font-semibold text-foreground group-hover:text-primary transition-colors">
                          {auth.kind}
                        </span>
                        <span className="text-muted-foreground ms-1.5 font-normal">
                          · {auth.target}
                        </span>
                      </div>
                      <span
                        className={`text-[11px] shrink-0 font-mono px-1.5 py-0.5 rounded ${
                          auth.severity === 'overdue'
                            ? 'bg-destructive-subtle text-destructive font-semibold'
                            : auth.severity === 'soon'
                            ? 'bg-warning-subtle text-warning-foreground font-semibold'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {formatDate(auth.expiresOn, 'short')}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </WidgetCard>
  );
}
