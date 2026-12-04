/**
 * Algerian Transit Débours & Invoicing Domain Logic (Gestion des Débours & Facturation de Transit)
 * 
 * Manages out-of-pocket expenses (droits de douane, aconage EPAL/DPWorld, frais compagnie maritime,
 * magasinage, scanner, etc.) paid by the transit broker on behalf of the importer client,
 * along with client provisions, agency fees, VAT, and final balance due.
 */

import { formatMoney } from '@/lib/format/money';
import { formatDate } from '@/lib/format/dates';

export type DeboursCategoryKey =
  | 'customs_duties'
  | 'port_handling'
  | 'shipping_agency'
  | 'demurrage_detention'
  | 'dry_port_storage'
  | 'scanner_inspection'
  | 'phytosanitary_conformity'
  | 'transport_delivery'
  | 'container_deposit'
  | 'other_expense';

export interface DeboursCategoryDef {
  key: DeboursCategoryKey;
  labelFr: string;
  labelAr: string;
  defaultDescriptionFr: string;
  defaultDescriptionAr: string;
}

export const DEBOURS_CATEGORIES: DeboursCategoryDef[] = [
  {
    key: 'customs_duties',
    labelFr: 'Droits & Taxes de Douane (Trésor Public)',
    labelAr: 'الحقوق والرسوم الجمركية (الخزينة العمومية)',
    defaultDescriptionFr: 'Quittance Trésor Public (Droits de douane, TVA, CS, DAPS, RID)',
    defaultDescriptionAr: 'وصل الخزينة العمومية (حقوق الجمرك، الرسم، مساهمة التضامن)',
  },
  {
    key: 'port_handling',
    labelFr: 'Aconage & Manutention Portuaire (EPAL/DPW)',
    labelAr: 'الشحن والتفريغ والمناولة المينائية',
    defaultDescriptionFr: 'Facture aconage & manutention portuaire',
    defaultDescriptionAr: 'فاتورة المناولة والتفريغ بالميناء',
  },
  {
    key: 'shipping_agency',
    labelFr: 'Frais Compagnie Maritime (Échange BAD)',
    labelAr: 'رسوم الوكالة البحرية وإذن التسليم',
    defaultDescriptionFr: 'Frais d\'agence maritime et délivrance du BAD',
    defaultDescriptionAr: 'رسوم استخراج إذن التسليم من الوكالة البحرية',
  },
  {
    key: 'demurrage_detention',
    labelFr: 'Surestaries & Détention Conteneurs',
    labelAr: 'غرامات التأخير والمكوث للحاويات',
    defaultDescriptionFr: 'Frais de dépassement de franchise conteneurs',
    defaultDescriptionAr: 'غرامات تجاوز فترة السماح للحاويات',
  },
  {
    key: 'dry_port_storage',
    labelFr: 'Magasinage & Port Sec (Zone sous-douane)',
    labelAr: 'المصادقة والتخزين بالميناء الجاف',
    defaultDescriptionFr: 'Frais de séjour et magasinage port sec',
    defaultDescriptionAr: 'رسوم المكوث والتخزين في الميناء الجاف',
  },
  {
    key: 'scanner_inspection',
    labelFr: 'Scanner & Visite Douanière',
    labelAr: 'السكانير ومعاينة التفتيش الجمركي',
    defaultDescriptionFr: 'Prestation passage scanner et pesage pont-bascule',
    defaultDescriptionAr: 'رسوم الفحص بالسكانير والوزن',
  },
  {
    key: 'phytosanitary_conformity',
    labelFr: 'Contrôle de Conformité & Vétérinaire (CACQE)',
    labelAr: 'مطابقة الجودة ومراقبة الصحة النباتية والبيطرية',
    defaultDescriptionFr: 'Frais d\'analyses de laboratoire et taxes sanitaires',
    defaultDescriptionAr: 'رسوم التحاليل المخبرية والمراقبة الصحية',
  },
  {
    key: 'transport_delivery',
    labelFr: 'Transport Routier & Traction Conteneurs',
    labelAr: 'النقل البري للسلع والحاويات',
    defaultDescriptionFr: 'Transport et traction conteneurs jusqu\'à l\'entrepôt client',
    defaultDescriptionAr: 'النقل البري للحاويات إلى مستودع العميل',
  },
  {
    key: 'container_deposit',
    labelFr: 'Caution d\'armateur (Chèque de garantie)',
    labelAr: 'ضمان وكيل الشحن (شيك الكفالة)',
    defaultDescriptionFr: 'Chèque de caution ou garantie conteneur remboursable',
    defaultDescriptionAr: 'شيك كفالة أو ضمان الحاويات المسترد',
  },
  {
    key: 'other_expense',
    labelFr: 'Autres débours justificatifs',
    labelAr: 'مصاريف أخرى مبررة',
    defaultDescriptionFr: 'Frais annexes engagés pour le compte du client',
    defaultDescriptionAr: 'مصاريف ملحقة أخرى لحساب العميل',
  },
];

export interface DeboursItem {
  id: string;
  firm_id?: string;
  file_id: string;
  category: string;
  description: string;
  amount_dzd: number;
  receipt_no?: string | null;
  paid_by: 'agency' | 'client';
  paid_on?: string | null;
  status: 'pending' | 'paid' | 'reimbursed';
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface BillingSummary {
  totalDeboursPaid: number; // Paid by agency, reimbursable
  totalDeboursPending: number; // Anticipated, not yet paid
  totalDeboursDirectClient: number; // Paid directly by client
  totalDeboursOverall: number; // Total of all debours
  clientProvisions: number; // Advances / provisions received from client
  agencyFees: number; // Transit agency fees (honoraires)
  vatRate: number; // VAT rate on agency fees (19% standard in Algeria)
  vatOnFees: number; // VAT amount on agency fees
  totalInvoiceAmount: number; // Total Debours Paid + Fees + VAT on fees
  balanceDue: number; // Net balance due from client (>0: client owes; <0: agency owes refund)
}

function roundToCent(val: number): number {
  return Math.round(val * 100) / 100;
}

/**
 * Calculates complete billing summary for a clearance file.
 * In Algerian transit regulations:
 * - Real debours are reimbursed at exact cost (not subject to brokerage VAT).
 * - Transit agency fees (Honoraires de dédouanement) are subject to 19% VAT.
 */
export function calculateBillingSummary(
  items: DeboursItem[],
  clientProvisions: number = 0,
  agencyFees: number = 45000,
  vatRate: number = 19
): BillingSummary {
  let totalDeboursPaid = 0;
  let totalDeboursPending = 0;
  let totalDeboursDirectClient = 0;

  for (const item of items) {
    const amt = Number(item.amount_dzd) || 0;
    if (item.paid_by === 'client') {
      totalDeboursDirectClient += amt;
    } else {
      // Paid or pending by agency
      if (item.status === 'paid') {
        totalDeboursPaid += amt;
      } else if (item.status === 'pending') {
        totalDeboursPending += amt;
      }
    }
  }

  totalDeboursPaid = roundToCent(totalDeboursPaid);
  totalDeboursPending = roundToCent(totalDeboursPending);
  totalDeboursDirectClient = roundToCent(totalDeboursDirectClient);
  const totalDeboursOverall = roundToCent(totalDeboursPaid + totalDeboursPending + totalDeboursDirectClient);

  const cleanProvisions = roundToCent(Math.max(0, Number(clientProvisions) || 0));
  const cleanFees = roundToCent(Math.max(0, Number(agencyFees) || 0));
  const vatOnFees = roundToCent(cleanFees * (vatRate / 100));

  const totalInvoiceAmount = roundToCent(totalDeboursPaid + cleanFees + vatOnFees);
  const balanceDue = roundToCent(totalInvoiceAmount - cleanProvisions);

  return {
    totalDeboursPaid,
    totalDeboursPending,
    totalDeboursDirectClient,
    totalDeboursOverall,
    clientProvisions: cleanProvisions,
    agencyFees: cleanFees,
    vatRate,
    vatOnFees,
    totalInvoiceAmount,
    balanceDue,
  };
}

export interface StatementMetadata {
  fileNumber: string;
  clientName: string;
  firmName?: string | null;
  goodsDescription?: string | null;
  locale: 'fr' | 'ar';
}

/**
 * Generates a clean, professional Statement of Expenses & Transit Invoice Summary
 * in French or Arabic for the importer client.
 */
export function formatBillingStatementText(
  summary: BillingSummary,
  items: DeboursItem[],
  meta: StatementMetadata
): string {
  const isAr = meta.locale === 'ar';
  const firm = meta.firmName || (isAr ? 'مكتب العبور الجمركي' : 'Cabinet de Transit');
  const lines: string[] = [];

  if (isAr) {
    lines.push(`📑 *كشف المصاريف المؤداة والفوترة الجمركية (Débours)*`);
    lines.push(`🏢 *${firm}*`);
    lines.push(`─────────────────────────`);
    lines.push(`📁 *الملف:* ${meta.fileNumber}`);
    lines.push(`👤 *العميل:* ${meta.clientName}`);
    if (meta.goodsDescription) lines.push(`📦 *البضاعة:* ${meta.goodsDescription}`);
    lines.push(`─────────────────────────`);
    lines.push(`*1. تفاصيل المصاريف المدفوعة لحسابكم (Débours Réels):*`);

    if (items.length === 0) {
      lines.push(`_لا توجد مصاريف مسجلة حالياً._`);
    } else {
      items.forEach((item, index) => {
        const cat = DEBOURS_CATEGORIES.find((c) => c.key === item.category);
        const catName = cat ? cat.labelAr : item.category;
        const receipt = item.receipt_no ? ` (وصل: ${item.receipt_no})` : '';
        const dateStr = item.paid_on ? ` - ${formatDate(item.paid_on, 'short', 'ar')}` : '';
        lines.push(`${index + 1}. ${item.description || catName}${receipt}${dateStr}`);
        lines.push(`   👈 *${formatMoney(item.amount_dzd, 'ar')}*`);
      });
    }

    lines.push(`─────────────────────────`);
    lines.push(`*2. الحساب الإجمالي والفوترة:*`);
    lines.push(`• إجمالي المصاريف المدفوعة: ${formatMoney(summary.totalDeboursPaid, 'ar')}`);
    lines.push(`• أتعاب العبور الجمركي (Honoraires): ${formatMoney(summary.agencyFees, 'ar')}`);
    lines.push(`• الرسم على القيمة المضافة (TVA 19%): ${formatMoney(summary.vatOnFees, 'ar')}`);
    lines.push(`👉 *إجمالي مبلغ الفاتورة:* ${formatMoney(summary.totalInvoiceAmount, 'ar')}`);
    lines.push(`• التسبيقات المستلمة من العميل (Provisions): ${formatMoney(summary.clientProvisions, 'ar')}`);
    lines.push(`─────────────────────────`);

    if (summary.balanceDue > 0) {
      lines.push(`💰 *الرصيد المتبقي الواجب للدفع:*`);
      lines.push(`👉 *${formatMoney(summary.balanceDue, 'ar')}*`);
    } else if (summary.balanceDue < 0) {
      lines.push(`💵 *رصيد فائض مستحق الإرجاع للعميل:*`);
      lines.push(`👉 *${formatMoney(Math.abs(summary.balanceDue), 'ar')}*`);
    } else {
      lines.push(`✅ *الحساب مسوى بالكامل (الرصيد 0 د.ج).*`);
    }
  } else {
    lines.push(`📑 *ÉTAT DES DÉBOURS ET FACTURATION DE TRANSIT*`);
    lines.push(`🏢 *${firm}*`);
    lines.push(`─────────────────────────`);
    lines.push(`📁 *Dossier:* ${meta.fileNumber}`);
    lines.push(`👤 *Client:* ${meta.clientName}`);
    if (meta.goodsDescription) lines.push(`📦 *Marchandise:* ${meta.goodsDescription}`);
    lines.push(`─────────────────────────`);
    lines.push(`*1. Détail des Débours engagés pour votre compte :*`);

    if (items.length === 0) {
      lines.push(`_Aucun débours enregistré pour le moment._`);
    } else {
      items.forEach((item, index) => {
        const cat = DEBOURS_CATEGORIES.find((c) => c.key === item.category);
        const catName = cat ? cat.labelFr : item.category;
        const receipt = item.receipt_no ? ` (Réf: ${item.receipt_no})` : '';
        const dateStr = item.paid_on ? ` - ${formatDate(item.paid_on, 'short', 'fr')}` : '';
        lines.push(`${index + 1}. ${item.description || catName}${receipt}${dateStr}`);
        lines.push(`   👈 *${formatMoney(item.amount_dzd, 'fr')}*`);
      });
    }

    lines.push(`─────────────────────────`);
    lines.push(`*2. Récapitulatif de Facturation :*`);
    lines.push(`• Total Débours Réels : ${formatMoney(summary.totalDeboursPaid, 'fr')}`);
    lines.push(`• Honoraires de Dédouanement : ${formatMoney(summary.agencyFees, 'fr')}`);
    lines.push(`• TVA sur Honoraires (19%) : ${formatMoney(summary.vatOnFees, 'fr')}`);
    lines.push(`👉 *Total Facture de Transit :* ${formatMoney(summary.totalInvoiceAmount, 'fr')}`);
    lines.push(`• Provisions / Avances Reçues : ${formatMoney(summary.clientProvisions, 'fr')}`);
    lines.push(`─────────────────────────`);

    if (summary.balanceDue > 0) {
      lines.push(`💰 *SOLDE NET À RÉGLER (RESTE DÛ) :*`);
      lines.push(`👉 *${formatMoney(summary.balanceDue, 'fr')}*`);
    } else if (summary.balanceDue < 0) {
      lines.push(`💵 *TROP-PERÇU EN FAVEUR DU CLIENT (À RESTITUER) :*`);
      lines.push(`👉 *${formatMoney(Math.abs(summary.balanceDue), 'fr')}*`);
    } else {
      lines.push(`✅ *Compte soldé (Solde net : 0,00 DA).*`);
    }
  }

  return lines.join('\n');
}
