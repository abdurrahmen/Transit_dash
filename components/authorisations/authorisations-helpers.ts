import { calculateDaysLeft, calculateSeverity } from '@/lib/deadlines';
import { getAuthorisationKindLabel } from '@/lib/domain/authorisation-kinds';
import type { Locale } from '@/lib/i18n/locale';
import type { AuthorisationItem } from './authorisation-status-badge';

export function partitionAuthorisations(
  authorisations: AuthorisationItem[],
  warningDays: number,
) {
  const todoList = authorisations
    .filter((a) => a.status === 'to_request' || a.status === 'requested')
    .sort((a, b) => {
      if (!a.requested_on && b.requested_on) return -1;
      if (a.requested_on && !b.requested_on) return 1;
      if (!a.requested_on && !b.requested_on) {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      return new Date(a.requested_on!).getTime() - new Date(b.requested_on!).getTime();
    });

  const expiringList = authorisations
    .filter((a) => {
      if (a.status !== 'obtained' || !a.expires_on) return false;
      const sev = calculateSeverity(calculateDaysLeft(a.expires_on), warningDays);
      return sev === 'overdue' || sev === 'soon';
    })
    .sort((a, b) => new Date(a.expires_on!).getTime() - new Date(b.expires_on!).getTime());

  const allList = [...authorisations].sort(
    (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
  );

  return { todoList, expiringList, allList };
}

export function matchesAuthorisationFilters(
  item: AuthorisationItem,
  {
    clientFilter,
    statusFilter,
    searchQuery,
    locale,
  }: {
    clientFilter: string;
    statusFilter: string;
    searchQuery: string;
    locale: Locale;
  },
): boolean {
  if (clientFilter !== 'all' && item.client_id !== clientFilter) return false;
  if (statusFilter !== 'all' && item.status !== statusFilter) return false;
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase().trim();
    const matchKind = (getAuthorisationKindLabel(item.kind, locale) || item.kind)
      .toLowerCase()
      .includes(q);
    const matchClient = item.client_name.toLowerCase().includes(q);
    const matchFile = item.file_number?.toLowerCase().includes(q);
    const matchRef = item.reference?.toLowerCase().includes(q);
    const matchBody = item.issuing_body?.toLowerCase().includes(q);
    if (!matchKind && !matchClient && !matchFile && !matchRef && !matchBody) return false;
  }
  return true;
}
