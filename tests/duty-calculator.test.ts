import { describe, it, expect } from 'vitest';
import {
  calculateCustomsDuties,
  formatCustomsQuoteText,
  CUSTOMS_CURRENCIES,
  TARIFF_DD_RATES,
  TARIFF_TVA_RATES,
  TARIFF_DAPS_RATES,
} from '@/lib/domain/duty-calculator';

describe('Customs Duty & Tax Calculator', () => {
  it('calculates standard Algerian customs duties correctly (EUR invoice, 30% DD, 19% TVA, 2% CS, 0% DAPS)', () => {
    // 10 000 EUR at 145 DZD = 1 450 000 DZD
    // Freight: 150 000 DZD, Insurance: 20 000 DZD
    // CAF = 1 450 000 + 150 000 + 20 000 = 1 620 000 DZD
    // DD (30%) = 1 620 000 * 0.30 = 486 000 DZD
    // DAPS (0%) = 0 DZD
    // CS (2%) = 1 620 000 * 0.02 = 32 400 DZD
    // TVA Base = CAF + DD + DAPS = 1 620 000 + 486 000 = 2 106 000 DZD
    // TVA (19%) = 2 106 000 * 0.19 = 400 140 DZD
    // RID = 2 500 DZD
    // Total Quittance = 486 000 + 0 + 32 400 + 400 140 + 2 500 = 921 040 DZD
    // Total Landed Cost = 1 620 000 + 921 040 = 2 541 040 DZD

    const res = calculateCustomsDuties({
      invoiceAmount: 10000,
      currency: 'EUR',
      exchangeRate: 145,
      freightDzd: 150000,
      insuranceDzd: 20000,
      ddRate: 30,
      tvaRate: 19,
      csRate: 2,
      dapsRate: 0,
      computerFee: 2500,
    });

    expect(res.invoiceValueDzd).toBe(1450000);
    expect(res.freightDzd).toBe(150000);
    expect(res.insuranceDzd).toBe(20000);
    expect(res.cafDzd).toBe(1620000);
    expect(res.ddAmount).toBe(486000);
    expect(res.dapsAmount).toBe(0);
    expect(res.csAmount).toBe(32400);
    expect(res.tvaBase).toBe(2106000);
    expect(res.tvaAmount).toBe(400140);
    expect(res.computerFee).toBe(2500);
    expect(res.totalDutiesAndTaxes).toBe(921040);
    expect(res.totalLandedCost).toBe(2541040);
    expect(res.effectiveTaxRate).toBeCloseTo((921040 / 1620000) * 100, 2);
  });

  it('correctly incorporates DAPS into TVA base and total', () => {
    // 5 000 USD at 134 DZD = 670 000 DZD
    // Freight: 0, Insurance: 0 -> CAF = 670 000 DZD
    // DD (15%) = 670 000 * 0.15 = 100 500 DZD
    // DAPS (60%) = 670 000 * 0.60 = 402 000 DZD
    // CS (2%) = 670 000 * 0.02 = 13 400 DZD
    // TVA Base = CAF + DD + DAPS = 670 000 + 100 500 + 402 000 = 1 172 500 DZD
    // TVA (19%) = 1 172 500 * 0.19 = 222 775 DZD
    // Total Quittance = 100 500 + 402 000 + 13 400 + 222 775 + 2 500 = 741 175 DZD

    const res = calculateCustomsDuties({
      invoiceAmount: 5000,
      currency: 'USD',
      exchangeRate: 134,
      ddRate: 15,
      tvaRate: 19,
      dapsRate: 60,
    });

    expect(res.cafDzd).toBe(670000);
    expect(res.ddAmount).toBe(100500);
    expect(res.dapsAmount).toBe(402000);
    expect(res.csAmount).toBe(13400);
    expect(res.tvaBase).toBe(1172500);
    expect(res.tvaAmount).toBe(222775);
    expect(res.totalDutiesAndTaxes).toBe(741175);
    expect(res.totalLandedCost).toBe(670000 + 741175);
  });

  it('handles raw DZD invoice with 0% DD (agricultural/exempt) and 9% reduced TVA', () => {
    const res = calculateCustomsDuties({
      invoiceAmount: 2000000,
      currency: 'DZD',
      exchangeRate: 1,
      freightDzd: 0,
      insuranceDzd: 0,
      ddRate: 0,
      tvaRate: 9,
      csRate: 0,
      dapsRate: 0,
      computerFee: 2500,
    });

    expect(res.cafDzd).toBe(2000000);
    expect(res.ddAmount).toBe(0);
    expect(res.dapsAmount).toBe(0);
    expect(res.csAmount).toBe(0);
    expect(res.tvaBase).toBe(2000000);
    expect(res.tvaAmount).toBe(180000);
    expect(res.totalDutiesAndTaxes).toBe(182500); // 180 000 TVA + 2 500 RID
  });

  it('handles zero or invalid amounts gracefully', () => {
    const res = calculateCustomsDuties({
      invoiceAmount: 0,
      currency: 'EUR',
      exchangeRate: 0,
      ddRate: 30,
      tvaRate: 19,
    });

    expect(res.cafDzd).toBe(0);
    expect(res.totalDutiesAndTaxes).toBe(2500); // Only computer fee
    expect(res.effectiveTaxRate).toBe(0);
  });

  it('exports valid presets and rates', () => {
    expect(CUSTOMS_CURRENCIES.length).toBeGreaterThanOrEqual(8);
    expect(TARIFF_DD_RATES.some((r) => r.value === 30)).toBe(true);
    expect(TARIFF_TVA_RATES.some((r) => r.value === 19)).toBe(true);
    expect(TARIFF_DAPS_RATES.some((r) => r.value === 60)).toBe(true);
  });

  it('formats quotation summary in French and Arabic', () => {
    const input = {
      invoiceAmount: 10000,
      currency: 'EUR',
      exchangeRate: 145,
      freightDzd: 100000,
      insuranceDzd: 15000,
      ddRate: 30,
      tvaRate: 19,
      csRate: 2,
      dapsRate: 0,
      computerFee: 2500,
    };
    const res = calculateCustomsDuties(input);

    const quoteFr = formatCustomsQuoteText(input, res, {
      clientName: 'SARL AGRO IMPORT',
      fileNumber: 'ALG-2026-0042',
      goodsDescription: 'Ligne de conditionnement',
      firmName: 'SARL DK TRANSIT',
      locale: 'fr',
    });

    expect(quoteFr).toContain('SIMULATION DES DROITS ET TAXES DE DOUANE');
    expect(quoteFr).toContain('SARL AGRO IMPORT');
    expect(quoteFr).toContain('ALG-2026-0042');
    expect(quoteFr).toContain('TOTAL QUITTANCE TRÉSOR PUBLIC');

    const quoteAr = formatCustomsQuoteText(input, res, {
      clientName: 'شركة أغرو للاستيراد',
      fileNumber: 'ALG-2026-0042',
      locale: 'ar',
    });

    expect(quoteAr).toContain('محاكاة تقديرية للحقوق والرسوم الجمركية');
    expect(quoteAr).toContain('شركة أغرو للاستيراد');
    expect(quoteAr).toContain('إجمالي الرسوم الجمركية الواجبة للدفع');
  });
});
