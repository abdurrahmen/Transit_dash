import { describe, it, expect } from 'vitest';
import {
  calculateBillingSummary,
  formatBillingStatementText,
  DEBOURS_CATEGORIES,
  type DeboursItem,
} from '@/lib/domain/debours';

describe('Transit Débours & Billing Calculations', () => {
  it('correctly calculates total debours, agency fees, VAT, and balance due when client owes', () => {
    // 3 paid debours:
    // Customs duties: 921 040 DZD
    // EPAL handling: 68 500 DZD
    // MSC BAD: 28 000 DZD
    // Total debours paid = 1 017 540 DZD
    // Provisions received: 1 000 000 DZD
    // Agency fees: 45 000 DZD
    // VAT on fees (19%): 45 000 * 0.19 = 8 550 DZD
    // Total invoice = 1 017 540 + 45 000 + 8 550 = 1 071 090 DZD
    // Balance due = 1 071 090 - 1 000 000 = 71 090 DZD (client owes)

    const items: DeboursItem[] = [
      {
        id: '1',
        file_id: 'f1',
        category: 'customs_duties',
        description: 'Quittance Douane n° 4281',
        amount_dzd: 921040,
        paid_by: 'agency',
        status: 'paid',
        paid_on: '2026-11-20',
      },
      {
        id: '2',
        file_id: 'f1',
        category: 'port_handling',
        description: 'Aconage EPAL',
        amount_dzd: 68500,
        paid_by: 'agency',
        status: 'paid',
        paid_on: '2026-11-22',
      },
      {
        id: '3',
        file_id: 'f1',
        category: 'shipping_agency',
        description: 'Frais BAD MSC',
        amount_dzd: 28000,
        paid_by: 'agency',
        status: 'paid',
        paid_on: '2026-11-23',
      },
    ];

    const summary = calculateBillingSummary(items, 1000000, 45000, 19);

    expect(summary.totalDeboursPaid).toBe(1017540);
    expect(summary.totalDeboursPending).toBe(0);
    expect(summary.agencyFees).toBe(45000);
    expect(summary.vatOnFees).toBe(8550);
    expect(summary.totalInvoiceAmount).toBe(1071090);
    expect(summary.clientProvisions).toBe(1000000);
    expect(summary.balanceDue).toBe(71090);
  });

  it('correctly handles surplus/overpayment to refund to client', () => {
    // Total debours paid: 100 000 DZD
    // Agency fees: 30 000 DZD
    // VAT on fees: 5 700 DZD
    // Total invoice: 135 700 DZD
    // Provisions received: 200 000 DZD
    // Balance due: 135 700 - 200 000 = -64 300 DZD (client is owed refund)

    const items: DeboursItem[] = [
      {
        id: '1',
        file_id: 'f1',
        category: 'port_handling',
        description: 'Frais portuaires',
        amount_dzd: 100000,
        paid_by: 'agency',
        status: 'paid',
      },
    ];

    const summary = calculateBillingSummary(items, 200000, 30000, 19);

    expect(summary.totalInvoiceAmount).toBe(135700);
    expect(summary.balanceDue).toBe(-64300);
  });

  it('distinguishes between pending debours, direct client debours, and agency-paid debours', () => {
    const items: DeboursItem[] = [
      {
        id: '1',
        file_id: 'f1',
        category: 'customs_duties',
        description: 'Quittance payée transitaire',
        amount_dzd: 500000,
        paid_by: 'agency',
        status: 'paid',
      },
      {
        id: '2',
        file_id: 'f1',
        category: 'transport_delivery',
        description: 'Transport en attente de facture',
        amount_dzd: 50000,
        paid_by: 'agency',
        status: 'pending',
      },
      {
        id: '3',
        file_id: 'f1',
        category: 'container_deposit',
        description: 'Chèque caution payé directement par client',
        amount_dzd: 200000,
        paid_by: 'client',
        status: 'paid',
      },
    ];

    const summary = calculateBillingSummary(items, 500000, 40000, 19);

    expect(summary.totalDeboursPaid).toBe(500000);
    expect(summary.totalDeboursPending).toBe(50000);
    expect(summary.totalDeboursDirectClient).toBe(200000);
    expect(summary.totalDeboursOverall).toBe(750000);
  });

  it('exports valid categories with French and Arabic labels', () => {
    expect(DEBOURS_CATEGORIES.length).toBeGreaterThanOrEqual(8);
    expect(DEBOURS_CATEGORIES.some((c) => c.key === 'customs_duties')).toBe(true);
    expect(DEBOURS_CATEGORIES.some((c) => c.key === 'port_handling')).toBe(true);
    expect(DEBOURS_CATEGORIES.some((c) => c.key === 'shipping_agency')).toBe(true);
  });

  it('formats billing statement text in French and Arabic', () => {
    const items: DeboursItem[] = [
      {
        id: '1',
        file_id: 'f1',
        category: 'customs_duties',
        description: 'Quittance Douane',
        amount_dzd: 921040,
        receipt_no: 'QUIT-04281',
        paid_by: 'agency',
        status: 'paid',
        paid_on: '2026-11-20',
      },
    ];
    const summary = calculateBillingSummary(items, 900000, 50000, 19);

    const statementFr = formatBillingStatementText(summary, items, {
      fileNumber: 'DK-2026-001',
      clientName: 'SARL AGRO IMPORT',
      goodsDescription: 'Ligne de conditionnement',
      firmName: 'SARL DK TRANSIT',
      locale: 'fr',
    });

    expect(statementFr).toContain('ÉTAT DES DÉBOURS ET FACTURATION DE TRANSIT');
    expect(statementFr).toContain('DK-2026-001');
    expect(statementFr).toContain('SARL AGRO IMPORT');
    expect(statementFr).toContain('QUIT-04281');
    expect(statementFr).toContain('SOLDE NET À RÉGLER');

    const statementAr = formatBillingStatementText(summary, items, {
      fileNumber: 'DK-2026-001',
      clientName: 'شركة أغرو للاستيراد',
      locale: 'ar',
    });

    expect(statementAr).toContain('كشف المصاريف المؤداة والفوترة الجمركية');
    expect(statementAr).toContain('DK-2026-001');
    expect(statementAr).toContain('شركة أغرو للاستيراد');
    expect(statementAr).toContain('الرصيد المتبقي الواجب للدفع');
  });
});
