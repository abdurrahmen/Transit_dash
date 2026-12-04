import { describe, it, expect } from 'vitest';
import { createTranslator } from 'next-intl';
import fr from '@/messages/fr.json';
import ar from '@/messages/ar.json';
import {
  calculateDaysLeft,
  calculateSeverity,
  evaluateAuthorisationExpiry,
  todayDz,
  addDays,
  daysBetween,
} from '@/lib/deadlines';
import { formatDate } from '@/lib/format';

describe('Deadlines Domain Logic', () => {
  describe('Algiers Timezone and Today Calculation (todayDz)', () => {
    it('returns Africa/Algiers date correctly at 23:30 UTC on month end', () => {
      // 2026-04-30 23:30 UTC is already 2026-05-01 00:30 in Africa/Algiers (UTC+1)
      const dateUtc = new Date('2026-04-30T23:30:00Z');
      expect(todayDz(dateUtc)).toBe('2026-05-01');
    });

    it('handles leap year day transition properly', () => {
      const dateUtc = new Date('2028-02-28T23:30:00Z');
      expect(todayDz(dateUtc)).toBe('2028-02-29');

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

  describe('ICU Deadline Messages (French and Arabic)', () => {
    const tFr = createTranslator({ locale: 'fr', messages: fr, namespace: 'deadline' });
    const tAr = createTranslator({ locale: 'ar', messages: ar, namespace: 'deadline' });

    it('translates today, tomorrow, yesterday, and all deadline kinds', () => {
      expect(tFr('today')).toBe("Aujourd'hui");
      expect(tAr('today')).toBe('اليوم');

      expect(tFr('tomorrow')).toBe('Demain');
      expect(tAr('tomorrow')).toBe('غداً');

      expect(tFr('yesterday')).toBe('Hier');
      expect(tAr('yesterday')).toBe('أمس');

      expect(tFr('declaration_due')).toBe('Déclaration due');
      expect(tAr('declaration_due')).toBe('أجل التصريح المفصل');

      expect(tFr('storage_ends')).toBe('Fin séjour temporaire');
      expect(tAr('storage_ends')).toBe('نهاية الإيداع المؤقت');

      expect(tFr('removal_due')).toBe('Enlèvement des marchandises');
      expect(tAr('removal_due')).toBe('أجل رفع البضائع');

      expect(tFr('authorisation_expires')).toBe('Expiration autorisation');
      expect(tAr('authorisation_expires')).toBe('انتهاء الترخيص');
    });

    it('formats French plural forms for inDays and lateDays', () => {
      expect(tFr('inDays', { count: 1 })).toBe('Dans 1 jour');
      expect(tFr('inDays', { count: 5 })).toBe('Dans 5 jours');
      expect(tFr('lateDays', { count: 1 })).toBe('En retard de 1 jour');
      expect(tFr('lateDays', { count: 4 })).toBe('En retard de 4 jours');
    });

    it('formats all Arabic CLDR plural forms (one, two, few, many, other)', () => {
      expect(tAr('inDays', { count: 1 })).toBe('خلال يوم واحد');
      expect(tAr('inDays', { count: 2 })).toBe('خلال يومين');
      expect(tAr('inDays', { count: 5 })).toBe('خلال 5 أيام');
      expect(tAr('inDays', { count: 11 })).toBe('خلال 11 يوماً');
      expect(tAr('inDays', { count: 100 })).toBe('خلال 100 يوم');

      expect(tAr('lateDays', { count: 1 })).toBe('متأخر بيوم واحد');
      expect(tAr('lateDays', { count: 2 })).toBe('متأخر بيومين');
      expect(tAr('lateDays', { count: 4 })).toBe('متأخر بـ 4 أيام');
      expect(tAr('lateDays', { count: 11 })).toBe('متأخر بـ 11 يوماً');
      expect(tAr('lateDays', { count: 100 })).toBe('متأخر بـ 100 يوم');
    });

    it('formats tooltips in French and Arabic', () => {
      const tooltipFr = tFr('tooltip', {
        label: tFr('declaration_due'),
        date: formatDate('2026-12-12', 'short', 'fr'),
        relative: tFr('inDays', { count: 5 }),
      });
      expect(tooltipFr).toBe('Déclaration due le 12/12/2026 (Dans 5 jours)');

      const tooltipAr = tAr('tooltip', {
        label: tAr('declaration_due'),
        date: formatDate('2026-12-12', 'short', 'ar'),
        relative: tAr('inDays', { count: 5 }),
      });
      expect(tooltipAr).toBe('أجل التصريح المفصل في 12/12/2026 (خلال 5 أيام)');
    });
  });

  describe('Authorisation Expiry Evaluation', () => {
    it('detects expiring soon and expired status with custom warning window', () => {
      const ref = '2026-11-21';
      const soon = evaluateAuthorisationExpiry('2026-12-01', 15, ref);
      expect(soon.isExpiringSoon).toBe(true);
      expect(soon.isExpired).toBe(false);
      expect(soon.severity).toBe('soon');

      const ok = evaluateAuthorisationExpiry('2026-12-11', 15, ref);
      expect(ok.isExpiringSoon).toBe(false);
      expect(ok.isExpired).toBe(false);
      expect(ok.severity).toBe('ok');

      const expired = evaluateAuthorisationExpiry('2026-11-19', 15, ref);
      expect(expired.isExpired).toBe(true);
      expect(expired.severity).toBe('overdue');
    });
  });
});
