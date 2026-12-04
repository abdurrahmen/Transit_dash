'use client';

import { useTranslations } from 'next-intl';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { calculateDaysLeft, calculateSeverity } from '@/lib/deadlines';
import type { AuthorisationStatus } from './authorisation-sheet-types';

export interface AuthorisationItem {
  id: string;
  firm_id: string;
  client_id: string;
  client_name: string;
  file_id: string | null;
  file_number: string | null;
  kind: string;
  issuing_body: string | null;
  reference: string | null;
  status: AuthorisationStatus;
  requested_on: string | null;
  obtained_on: string | null;
  expires_on: string | null;
  single_window_entered_on: string | null;
  document_id: string | null;
  notes: string | null;
  updated_at: string;
  created_at: string;
  document?: {
    id: string;
    current_version_id: string | null;
    original_name: string | null;
  } | null;
}

export function AuthorisationStatusBadge({
  item,
  warningDays,
}: {
  item: AuthorisationItem;
  warningDays: number;
}) {
  const t = useTranslations('authorisations');

  const expirySeverity =
    item.status === 'obtained' && item.expires_on
      ? calculateSeverity(calculateDaysLeft(item.expires_on), warningDays)
      : 'ok';

  switch (item.status) {
    case 'obtained':
      return (
        <div className="flex items-center gap-1.5 flex-wrap">
          <Badge
            variant="outline"
            className="bg-success-subtle text-success-subtle-foreground border-success/30 gap-1 text-[11px]"
          >
            <CheckCircle2 className="size-3 text-success" />
            <span>{t('status.obtained')}</span>
          </Badge>
          {item.expires_on && expirySeverity === 'overdue' && (
            <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
              {t('status.expiredBadge')}
            </Badge>
          )}
          {item.expires_on && expirySeverity === 'soon' && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 border-warning/40">
              {t('status.expiringSoonBadge')}
            </Badge>
          )}
        </div>
      );
    case 'requested':
      return (
        <Badge
          variant="outline"
          className="bg-primary/10 text-primary border-primary/30 gap-1 text-[11px]"
        >
          <span>{t('status.requested')}</span>
        </Badge>
      );
    case 'refused':
      return (
        <Badge
          variant="outline"
          className="bg-destructive-subtle text-destructive-subtle-foreground border-destructive/30 gap-1 text-[11px]"
        >
          <XCircle className="size-3 text-destructive" />
          <span>{t('status.refused')}</span>
        </Badge>
      );
    case 'to_request':
    default:
      return (
        <Badge variant="outline" className="text-muted-foreground border-border text-[11px]">
          <span>{t('status.to_request')}</span>
        </Badge>
      );
  }
}
