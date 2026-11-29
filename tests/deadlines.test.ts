import { describe, it, expect } from 'vitest';
import {
  calculateDaysLeft,
  calculateSeverity,
  formatDeadlineRelative,
  getDeadlineLabel,
  getDeadlineTooltip,
  evaluateAuthorisationExpiry,
  todayDz,
  addDays,
  daysBetween,
} from '@/lib/deadlines';

describe('Deadlines Domain Logic', () => {
  describe('Algiers Timezone and Today Calculation (todayDz)', () => {
    it('returns Africa/Algiers date correctly at 23:30 UTC on month end', () => {
      // 2026-04-30 23:30 UTC is already 2026-05-01 00:30 in Africa/Algiers (UTC+1)
      const dateUtc = new Date('2026-04-30T23:30:00Z');
      expect(todayDz(dateUtc)).toBe('2026-05-01');
    });

    it('handles leap year day transition properly', () => {
      // 2028 is a leap year (February has 29 days)
      // 2028-02-28 23:30 UTC is 2028-02-29 00:30 in Algiers
      const dateUtc = new Date('2028-02-28T23:30:00Z');
      expect(todayDz(dateUtc)).toBe('2028-02-29');

      // 2028-02-29 23:30 UTC is 2028-03-01 00:30 in Algiers
      const leapEndUtc = new Date('2028-02-29T23:30:00Z');
      expect(todayDz(leapEndUtc)).toBe('2028-03-01');
    });

    it('handles normal day transition at 23:30 UTC', () => {
      const normalUtc = new Date('2026-11-20T23:30:00Z');
      expect(todayDz(normalUtc)).toBe('2026-11-21');
    });
  });

  describe('Day Arithmetic and Days Left', () => {
    it('calculates days between across month ends', () => {
      expect(daysBetween('2026-01-31', '2026-02-01')).toBe(1);
      expect(daysBetween('2026-02-01', '2026-01-31')).toBe(-1);
    });

    it('calculates days between across leap years', () => {
      expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2);
    });

    it('adds days correctly across year ends', () => {
      expect(addDays('2026-12-30', 5)).toBe('2027-01-04');
    });

    it('calculates daysLeft relative to a reference date', () => {
      const ref = '2026-11-21';
      expect(calculateDaysLeft('2026-11-21', ref)).toBe(0);
      expect(calculateDaysLeft('2026-11-24', ref)).toBe(3);
      expect(calculateDaysLeft('2026-11-19', ref)).toBe(-2);
    });
  });

  describe('Severity Calculation', () => {
    it('returns overdue when daysLeft is negative', () => {
      expect(calculateSeverity(-1)).toBe('overdue');
      expect(calculateSeverity(-10)).toBe('overdue');
    });

    it('returns soon when daysLeft is between 0 and warningDays (default 3)', () => {
      expect(calculateSeverity(0)).toBe('soon');
      expect(calculateSeverity(1)).toBe('soon');
      expect(calculateSeverity(3)).toBe('soon');
    });

    it('returns ok when daysLeft is strictly greater than warningDays', () => {
      expect(calculateSeverity(4)).toBe('ok');
      expect(calculateSeverity(20)).toBe('ok');
    });
  });

  describe('Relative Formatting (French and Arabic)', () => {
    it('formats today, tomorrow, yesterday, and future/past days', () => {
      expect(formatDeadlineRelative(0, 'fr')).toBe("Aujourd'hui");
      expect(formatDeadlineRelative(0, 'ar')).toBe('اليوم');

      expect(formatDeadlineRelative(1, 'fr')).toBe('Demain');
      expect(formatDeadlineRelative(1, 'ar')).toBe('غداً');

      expect(formatDeadlineRelative(-1, 'fr')).toBe('Hier');
      expect(formatDeadlineRelative(-1, 'ar')).toBe('أمس');

      expect(formatDeadlineRelative(5, 'fr')).toBe('Dans 5 jours');
      expect(formatDeadlineRelative(5, 'ar')).toBe('خلال 5 أيام');

      expect(formatDeadlineRelative(-4, 'fr')).toBe('En retard de 4 jours');
      expect(formatDeadlineRelative(-4, 'ar')).toBe('متأخر بـ 4 أيام');
    });
  });

  describe('Labels and Tooltips', () => {
    it('returns labels in French and Arabic for all kinds', () => {
      expect(getDeadlineLabel('declaration_due', 'fr')).toBe('Déclaration due');
      expect(getDeadlineLabel('declaration_due', 'ar')).toBe('أجل التصريح المفصل');

      expect(getDeadlineLabel('storage_ends', 'fr')).toBe('Fin séjour temporaire');
      expect(getDeadlineLabel('storage_ends', 'ar')).toBe('نهاية الإيداع المؤقت');

      expect(getDeadlineLabel('removal_due', 'fr')).toBe('Enlèvement des marchandises');
      expect(getDeadlineLabel('removal_due', 'ar')).toBe('أجل رفع البضائع');

      expect(getDeadlineLabel('authorisation_expires', 'fr')).toBe('Expiration autorisation');
      expect(getDeadlineLabel('authorisation_expires', 'ar')).toBe('انتهاء الترخيص');
    });

    it('formats tooltip text with date and relative status', () => {
      const tooltipFr = getDeadlineTooltip('declaration_due', '2026-12-12', 5, 'fr');
      expect(tooltipFr).toContain('Déclaration due le 12/12/2026 (Dans 5 jours)');

      const tooltipAr = getDeadlineTooltip('declaration_due', '2026-12-12', 5, 'ar');
      expect(tooltipAr).toContain('أجل التصريح المفصل في 12/12/2026 (خلال 5 أيام)');
    });
  });

  describe('Authorisation Expiry Evaluation', () => {
    it('detects expiring soon and expired status with custom warning window', () => {
      const ref = '2026-11-21';
      // 10 days left, warning window 15 days -> isExpiringSoon true, isExpired false
      const soon = evaluateAuthorisationExpiry('2026-12-01', 15, ref);
      expect(soon.isExpiringSoon).toBe(true);
      expect(soon.isExpired).toBe(false);
      expect(soon.severity).toBe('soon');

      // 20 days left, warning window 15 days -> ok
      const ok = evaluateAuthorisationExpiry('2026-12-11', 15, ref);
      expect(ok.isExpiringSoon).toBe(false);
      expect(ok.isExpired).toBe(false);
      expect(ok.severity).toBe('ok');

      // 2 days ago -> expired
      const expired = evaluateAuthorisationExpiry('2026-11-19', 15, ref);
      expect(expired.isExpired).toBe(true);
      expect(expired.severity).toBe('overdue');
    });
  });
});
