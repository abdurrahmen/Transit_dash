import { describe, it, expect } from 'vitest';
import { calculateDemurrageStatus } from '@/lib/deadlines';
import { parseContainerNotes, serializeContainerNotes } from '@/lib/domain/container';

describe('Demurrage and Free-Time Tracking', () => {
  const refDate = '2026-11-20'; // Reference date: 20 Nov 2026

  describe('calculateDemurrageStatus', () => {
    it('returns null if no start date is provided', () => {
      expect(calculateDemurrageStatus(null)).toBeNull();
      expect(calculateDemurrageStatus(undefined)).toBeNull();
    });

    it('calculates free time and ok severity when comfortably within free days', () => {
      // Arrived 2026-11-15, 15 days free time -> expires 2026-11-30.
      // Reference date 2026-11-20 -> 10 days remaining.
      const status = calculateDemurrageStatus('2026-11-15', 15, null, 35, 'USD', refDate);

      expect(status).not.toBeNull();
      expect(status?.expiryDate).toBe('2026-11-30');
      expect(status?.daysRemaining).toBe(10);
      expect(status?.isOverdue).toBe(false);
      expect(status?.isExpiringSoon).toBe(false);
      expect(status?.isReturned).toBe(false);
      expect(status?.severity).toBe('ok');
      expect(status?.estimatedPenalty).toBeNull();
    });

    it('flags soon warning when 3 days or fewer remaining', () => {
      // Arrived 2026-11-08, 15 days free time -> expires 2026-11-23.
      // Reference date 2026-11-20 -> 3 days remaining.
      const status = calculateDemurrageStatus('2026-11-08', 15, null, null, 'USD', refDate);

      expect(status?.daysRemaining).toBe(3);
      expect(status?.isExpiringSoon).toBe(true);
      expect(status?.isOverdue).toBe(false);
      expect(status?.severity).toBe('soon');
    });

    it('calculates overdue demurrage days and financial penalty when expired', () => {
      // Arrived 2026-11-01, 15 days free time -> expired 2026-11-16.
      // Reference date 2026-11-20 -> 4 days overdue (-4).
      const dailyRate = 40; // 40 USD / day
      const status = calculateDemurrageStatus('2026-11-01', 15, null, dailyRate, 'USD', refDate);

      expect(status?.daysRemaining).toBe(-4);
      expect(status?.isOverdue).toBe(true);
      expect(status?.severity).toBe('overdue');
      expect(status?.estimatedPenalty).toEqual({
        daysOverdue: 4,
        dailyRate: 40,
        currency: 'USD',
        totalAmount: 160,
      });
    });

    it('marks container as returned when returnedAt date is provided', () => {
      // Returned on 2026-11-18 before expiry 2026-11-25 -> returned on time
      const status = calculateDemurrageStatus('2026-11-10', 15, '2026-11-18', 35, 'USD', refDate);

      expect(status?.isReturned).toBe(true);
      expect(status?.isOverdue).toBe(false);
      expect(status?.severity).toBe('ok');
      expect(status?.returnedAt).toBe('2026-11-18');
      expect(status?.estimatedPenalty).toBeNull();
    });
  });

  describe('Container Notes Serialization & Parsing', () => {
    it('parses null or empty string to defaults', () => {
      const parsed = parseContainerNotes(null);
      expect(parsed.freeTimeDays).toBe(15);
      expect(parsed.returnedAt).toBeNull();
      expect(parsed.dailyRate).toBeNull();
      expect(parsed.textNotes).toBe('');
    });

    it('parses regular plain text notes without metadata safely', () => {
      const parsed = parseContainerNotes('Colis fragile, plomb intact');
      expect(parsed.freeTimeDays).toBe(15);
      expect(parsed.returnedAt).toBeNull();
      expect(parsed.textNotes).toBe('Colis fragile, plomb intact');
    });

    it('round-trips structured metadata and preserves custom notes', () => {
      const original = {
        freeTimeDays: 21,
        returnedAt: '2026-11-25',
        dailyRate: 45,
        currency: 'EUR',
        textNotes: 'CMA CGM franchise 21j négociée',
      };

      const serialized = serializeContainerNotes(original);
      expect(serialized.startsWith('{')).toBe(true);

      const parsed = parseContainerNotes(serialized);
      expect(parsed.freeTimeDays).toBe(21);
      expect(parsed.returnedAt).toBe('2026-11-25');
      expect(parsed.dailyRate).toBe(45);
      expect(parsed.currency).toBe('EUR');
      expect(parsed.textNotes).toBe('CMA CGM franchise 21j négociée');
    });

    it('keeps notes as plain text if no tracking overrides are specified', () => {
      const serialized = serializeContainerNotes({
        freeTimeDays: 15,
        returnedAt: null,
        dailyRate: null,
        currency: 'USD',
        textNotes: 'Simple note',
      });

      expect(serialized).toBe('Simple note');
    });
  });
});
