import { todayDz, addDays, daysBetween, formatDate } from '@/lib/format';

export type DeadlineKind =
  | 'declaration_due'
  | 'storage_ends'
  | 'removal_due'
  | 'authorisation_expires';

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
  }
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
