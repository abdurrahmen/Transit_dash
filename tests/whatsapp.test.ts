import { describe, it, expect } from 'vitest';
import {
  sanitizeWhatsAppPhone,
  buildWhatsAppLink,
  buildWhatsAppMessage,
} from '@/lib/domain/whatsapp';

describe('WhatsApp updates helper', () => {
  describe('sanitizeWhatsAppPhone', () => {
    it('converts local Algerian 10-digit 05/06/07 numbers to 213 international format', () => {
      expect(sanitizeWhatsAppPhone('0550123456')).toBe('213550123456');
      expect(sanitizeWhatsAppPhone('0661405060')).toBe('213661405060');
      expect(sanitizeWhatsAppPhone('0770112233')).toBe('213770112233');
    });

    it('handles Algerian numbers with spaces and dashes', () => {
      expect(sanitizeWhatsAppPhone('0550 12 34 56')).toBe('213550123456');
      expect(sanitizeWhatsAppPhone('+213 550-12-34-56')).toBe('213550123456');
    });

    it('handles numbers already prefixed with +213 or 00213', () => {
      expect(sanitizeWhatsAppPhone('+213550123456')).toBe('213550123456');
      expect(sanitizeWhatsAppPhone('00213550123456')).toBe('213550123456');
    });

    it('preserves international non-Algerian numbers without leading plus', () => {
      expect(sanitizeWhatsAppPhone('+33612345678')).toBe('33612345678');
      expect(sanitizeWhatsAppPhone('+1 555 123 4567')).toBe('15551234567');
    });
  });

  describe('buildWhatsAppLink', () => {
    it('constructs correct wa.me link with encoded text', () => {
      const link = buildWhatsAppLink('0550123456', 'Bonjour Karim');
      expect(link).toBe('https://wa.me/213550123456?text=Bonjour%20Karim');
    });

    it('works when phone is empty', () => {
      const link = buildWhatsAppLink('', 'Hello');
      expect(link).toBe('https://wa.me/?text=Hello');
    });
  });

  describe('buildWhatsAppMessage', () => {
    it('builds a French message for arrival stage with container demurrage alerts', () => {
      const msg = buildWhatsAppMessage({
        fileNumber: 'DT-2026-00042',
        clientName: 'SARL Méditerranée Import',
        clientReference: 'PO-991',
        goodsDescription: 'Pompes industrielles',
        stage: 'arrival',
        arrivedOn: '2026-11-20',
        shippingLine: 'MSC',
        vesselName: 'MSC INES',
        billOfLadingNo: 'MSCU1234567',
        firmName: 'SARL DK TRANSIT',
        containers: [
          {
            container_no: 'MSCU9876543',
            notes: JSON.stringify({ freeTimeDays: 7, dailyRate: 50, currency: 'USD' }),
          },
        ],
        locale: 'fr',
      });

      expect(msg).toContain('*SARL DK TRANSIT*');
      expect(msg).toContain('DT-2026-00042');
      expect(msg).toContain('SARL Méditerranée Import');
      expect(msg).toContain('MSCU1234567');
      expect(msg).toContain('MSC - MSC INES');
      expect(msg).toContain('Navire arrivé au port');
      expect(msg).toContain('Alerte franchise conteneurs (Surestaries)');
    });

    it('builds an Arabic message for release stage (BAE)', () => {
      const msg = buildWhatsAppMessage({
        fileNumber: 'DT-2026-00042',
        clientName: 'شركة الأطلس للتجارة',
        stage: 'release',
        declarationNo: '1601-2026-0099',
        firmName: 'مكتب العبور الجزائري',
        locale: 'ar',
      });

      expect(msg).toContain('مكتب العبور الجزائري');
      expect(msg).toContain('DT-2026-00042');
      expect(msg).toContain('شركة الأطلس للتجارة');
      expect(msg).toContain('Bon à Enlever - BAE');
      expect(msg).toContain('جاهزة للخروج من الميناء');
    });

    it('builds an inspection message with customs channel in French and Arabic', () => {
      const frMsg = buildWhatsAppMessage({
        fileNumber: 'DT-01',
        clientName: 'Client FR',
        stage: 'inspection',
        customsChannel: 'green',
        locale: 'fr',
      });
      expect(frMsg).toContain('Circuit douanier Vert 🟢');

      const arMsg = buildWhatsAppMessage({
        fileNumber: 'DT-01',
        clientName: 'عميل',
        stage: 'inspection',
        customsChannel: 'orange',
        locale: 'ar',
      });
      expect(arMsg).toContain('المسار البرتقالي 🟠');
    });
  });
});
