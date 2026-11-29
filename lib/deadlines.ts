import { todayDz, addDays, daysBetween, formatDate } from '@/lib/format';

export type DeadlineKind =
  | 'declaration_due'
  | 'storage_ends'
  | 'removal_due'
  | 'authorisation_expires'
  | 'demurrage_free_time';

export type DeadlineSeverity = 'overdue' | 'soon' | 'ok';

export interface DeadlineRecord {
  kind: DeadlineKind;
  dueOn: string;
  daysLeft: number;
  severity: DeadlineSeverity;
  authorisationId?: string | null;
}

/**
 * Calculates days remaining from reference date (defaults to today in Algiers) to due date.
 * Positive = future, 0 = today, negative = past (overdue).
 */
export function calculateDaysLeft(dueOn: string, referenceDate?: string): number {
  const today = referenceDate ?? todayDz();
  return daysBetween(today, dueOn);
}

/**
 * Determines deadline severity based on days left and threshold.
 */
export function calculateSeverity(
  daysLeft: number,
  warningDays: number = 3
): DeadlineSeverity {
  if (daysLeft < 0) {
    return 'overdue';
  }
  if (daysLeft <= warningDays) {
    return 'soon';
  }
  return 'ok';
}

/**
 * Formats relative deadline time for chips and badges.
 */
export function formatDeadlineRelative(daysLeft: number, locale: 'fr' | 'ar' = 'fr'): string {
  if (daysLeft === 0) {
    return locale === 'ar' ? 'اليوم' : "Aujourd'hui";
  }
  if (daysLeft === 1) {
    return locale === 'ar' ? 'غداً' : 'Demain';
  }
  if (daysLeft === -1) {
    return locale === 'ar' ? 'أمس' : 'Hier';
  }
  if (daysLeft > 1) {
    return locale === 'ar' ? `خلال ${daysLeft} أيام` : `Dans ${daysLeft} jours`;
  }
  const abs = Math.abs(daysLeft);
  return locale === 'ar' ? `متأخر بـ ${abs} أيام` : `En retard de ${abs} jours`;
}

/**
 * Gets standard localized label for deadline kinds.
 */
export function getDeadlineLabel(kind: DeadlineKind, locale: 'fr' | 'ar' = 'fr'): string {
  switch (kind) {
    case 'declaration_due':
      return locale === 'ar' ? 'أجل التصريح المفصل' : 'Déclaration due';
    case 'storage_ends':
      return locale === 'ar' ? 'نهاية الإيداع المؤقت' : 'Fin séjour temporaire';
    case 'removal_due':
      return locale === 'ar' ? 'أجل رفع البضائع' : 'Enlèvement des marchandises';
    case 'authorisation_expires':
      return locale === 'ar' ? 'انتهاء الترخيص' : 'Expiration autorisation';
    case 'demurrage_free_time':
      return locale === 'ar' ? 'نهاية فترة السماح (غرامات التأخير)' : 'Fin de franchise (Surestaries)';
  }
}

export interface DemurrageStatus {
  freeTimeDays: number;
  startDate: string;
  expiryDate: string;
  returnedAt: string | null;
  daysRemaining: number;
  isOverdue: boolean;
  isExpiringSoon: boolean;
  isReturned: boolean;
  severity: DeadlineSeverity;
  estimatedPenalty: {
    daysOverdue: number;
    dailyRate: number;
    currency: string;
    totalAmount: number;
  } | null;
}

/**
 * Calculates demurrage / free-time status for shipping containers.
 * @param startDate Arrival date or container discharge date (YYYY-MM-DD)
 * @param freeTimeDays Number of free days granted by the shipping line (default: 15)
 * @param returnedAt Date the empty container was returned to port/depot (if returned)
 * @param dailyRate Optional daily demurrage rate
 * @param currency Currency of the rate (EUR, USD, DZD)
 * @param referenceDate Optional reference date (defaults to today in Algiers)
 */
export function calculateDemurrageStatus(
  startDate?: string | null,
  freeTimeDays: number = 15,
  returnedAt?: string | null,
  dailyRate?: number | null,
  currency: string = 'USD',
  referenceDate?: string
): DemurrageStatus | null {
  if (!startDate) return null;

  const expiryDate = addDays(startDate, freeTimeDays);
  const isReturned = Boolean(returnedAt);
  const effectiveEndDate = returnedAt ?? (referenceDate ?? todayDz());
  const daysRemaining = daysBetween(effectiveEndDate, expiryDate);
  const isOverdue = !isReturned && daysRemaining < 0;
  const isExpiringSoon = !isReturned && daysRemaining >= 0 && daysRemaining <= 3;

  const severity: DeadlineSeverity = isReturned
    ? 'ok'
    : isOverdue
    ? 'overdue'
    : isExpiringSoon
    ? 'soon'
    : 'ok';

  let estimatedPenalty = null;
  if (isOverdue && dailyRate && dailyRate > 0) {
    const daysOverdue = Math.abs(daysRemaining);
    estimatedPenalty = {
      daysOverdue,
      dailyRate,
      currency,
      totalAmount: daysOverdue * dailyRate,
    };
  }

  return {
    freeTimeDays,
    startDate,
    expiryDate,
    returnedAt: returnedAt || null,
    daysRemaining,
    isOverdue,
    isExpiringSoon,
    isReturned,
    severity,
    estimatedPenalty,
  };
}

/**
 * Builds localized tooltip text for a deadline.
 * Example: "Déclaration due le 12/12/2026 (Dans 5 jours)"
 */
export function getDeadlineTooltip(
  kind: DeadlineKind,
  dueOn: string,
  daysLeft: number,
  locale: 'fr' | 'ar' = 'fr'
): string {
  const label = getDeadlineLabel(kind, locale);
  const formattedDate = formatDate(dueOn, 'short', locale);
  const relative = formatDeadlineRelative(daysLeft, locale);

  if (locale === 'ar') {
    return `${label} في ${formattedDate} (${relative})`;
  }
  return `${label} le ${formattedDate} (${relative})`;
}

/**
 * Helper for standalone authorisations expiry calculation.
 */
export function evaluateAuthorisationExpiry(
  expiresOn: string,
  warningDays: number = 15,
  referenceDate?: string
): {
  daysLeft: number;
  severity: DeadlineSeverity;
  isExpired: boolean;
  isExpiringSoon: boolean;
} {
  const daysLeft = calculateDaysLeft(expiresOn, referenceDate);
  const severity = calculateSeverity(daysLeft, warningDays);
  return {
    daysLeft,
    severity,
    isExpired: daysLeft < 0,
    isExpiringSoon: daysLeft >= 0 && daysLeft <= warningDays,
  };
}

export { todayDz, addDays, daysBetween };
