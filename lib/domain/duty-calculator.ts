/**
 * Algerian Customs Duty & Tax Calculator (Simulateur Droits & Taxes Douaniers - ALCES / SIGAD)
 * 
 * Computes customs duties, DAPS, Solidarity Contribution (CS), TVA, and total
 * customs treasury clearance receipt (Quittance Trésor Public) according to Algerian customs regulations.
 */

import { formatMoney } from '@/lib/format/money';
import { formatPercentage } from '@/lib/format/numbers';

export interface CurrencyPreset {
  code: string;
  nameFr: string;
  nameAr: string;
  defaultRate: number;
}

export const CUSTOMS_CURRENCIES: CurrencyPreset[] = [
  { code: 'EUR', nameFr: 'Euro (EUR)', nameAr: 'يورو (EUR)', defaultRate: 145.0 },
  { code: 'USD', nameFr: 'Dollar US (USD)', nameAr: 'دولار أمريكي (USD)', defaultRate: 134.0 },
  { code: 'CNY', nameFr: 'Yuan Chinois (CNY)', nameAr: 'يوان صيني (CNY)', defaultRate: 18.5 },
  { code: 'GBP', nameFr: 'Livre Sterling (GBP)', nameAr: 'جنيه إسترليني (GBP)', defaultRate: 172.0 },
  { code: 'CAD', nameFr: 'Dollar Canadien (CAD)', nameAr: 'دولار كندي (CAD)', defaultRate: 98.0 },
  { code: 'CHF', nameFr: 'Franc Suisse (CHF)', nameAr: 'فرنك سويسري (CHF)', defaultRate: 152.0 },
  { code: 'TRY', nameFr: 'Livre Turque (TRY)', nameAr: 'ليرة تركية (TRY)', defaultRate: 4.1 },
  { code: 'AED', nameFr: 'Dirham Émirats (AED)', nameAr: 'درهم إماراتي (AED)', defaultRate: 36.5 },
  { code: 'DZD', nameFr: 'Dinar Algérien (DZD)', nameAr: 'دينار جزائري (DZD)', defaultRate: 1.0 },
];

export const TARIFF_DD_RATES = [
  { value: 0, labelFr: '0% - Exonéré (Matériel agricole, conventions)', labelAr: '0% - معفى (عتاد فلاحي، اتفاقيات)' },
  { value: 5, labelFr: '5% - Matières premières & Équipements de production', labelAr: '5% - مواد أولية ومعدات إنتاج' },
  { value: 15, labelFr: '15% - Produits semi-finis & Pièces de rechange', labelAr: '15% - منتجات نصف مصنعة وقطع غيار' },
  { value: 30, labelFr: '30% - Produits finis & Biens de consommation', labelAr: '30% - منتجات نهائية وسلع استهلاكية' },
];

export const TARIFF_TVA_RATES = [
  { value: 19, labelFr: '19% - Taux standard', labelAr: '19% - المعدل العادي' },
  { value: 9, labelFr: '9% - Taux réduit (Produits de base, santé)', labelAr: '9% - معدل مخفض (مواد أساسية، أدوية)' },
  { value: 0, labelFr: '0% - Exonéré', labelAr: '0% - معفى' },
];

export const TARIFF_DAPS_RATES = [
  { value: 0, labelFr: '0% - Non soumis au DAPS', labelAr: '0% - غير خاضع' },
  { value: 30, labelFr: '30%', labelAr: '30%' },
  { value: 50, labelFr: '50%', labelAr: '50%' },
  { value: 60, labelFr: '60%', labelAr: '60%' },
  { value: 70, labelFr: '70%', labelAr: '70%' },
  { value: 100, labelFr: '100%', labelAr: '100%' },
  { value: 120, labelFr: '120%', labelAr: '120%' },
  { value: 200, labelFr: '200%', labelAr: '200%' },
];

export const DEFAULT_COMPUTER_FEE = 2500; // Redevance informatique douanière standard (DZD)

export interface DutyCalculationInput {
  invoiceAmount: number;
  currency: string;
  exchangeRate: number;
  freightDzd?: number;
  insuranceDzd?: number;
  ddRate: number; // e.g. 5, 15, 30
  tvaRate: number; // e.g. 19, 9, 0
  csRate?: number; // Standard: 2 (%)
  dapsRate?: number; // e.g. 0, 30, 60 (%)
  computerFee?: number; // Standard: 2500 (DZD)
}

export interface DutyCalculationResult {
  // Bases
  invoiceValueDzd: number;
  freightDzd: number;
  insuranceDzd: number;
  cafDzd: number; // Assiette de base pour DD, DAPS, CS

  // Droits et Taxes
  ddRate: number;
  ddAmount: number;
  dapsRate: number;
  dapsAmount: number;
  csRate: number;
  csAmount: number;
  tvaRate: number;
  tvaBase: number; // CAF + DD + DAPS
  tvaAmount: number;
  computerFee: number;

  // Totaux
  totalDutiesAndTaxes: number; // Quittance Trésor Public (DD + DAPS + CS + TVA + RID)
  totalLandedCost: number; // Valeur CAF + Quittance Douane
  effectiveTaxRate: number; // (totalDutiesAndTaxes / cafDzd) * 100
}

function roundToCent(val: number): number {
  return Math.round(val * 100) / 100;
}

/**
 * Calculates Algerian customs duties and taxes based on the official calculation formula.
 */
export function calculateCustomsDuties(input: DutyCalculationInput): DutyCalculationResult {
  const invoiceAmount = Math.max(0, Number(input.invoiceAmount) || 0);
  const exchangeRate = Math.max(0, Number(input.exchangeRate) || 1);
  const freightDzd = Math.max(0, Number(input.freightDzd) || 0);
  const insuranceDzd = Math.max(0, Number(input.insuranceDzd) || 0);

  const ddRate = Math.max(0, Number(input.ddRate) || 0);
  const tvaRate = Math.max(0, Number(input.tvaRate) || 0);
  const csRate = input.csRate !== undefined ? Math.max(0, Number(input.csRate)) : 2; // Default 2%
  const dapsRate = Math.max(0, Number(input.dapsRate) || 0);
  const computerFee = input.computerFee !== undefined ? Math.max(0, Number(input.computerFee)) : DEFAULT_COMPUTER_FEE;

  // 1. Valeur facture en DZD
  const invoiceValueDzd = roundToCent(invoiceAmount * exchangeRate);

  // 2. Valeur CAF en DZD (Assiette douanière principale)
  const cafDzd = roundToCent(invoiceValueDzd + freightDzd + insuranceDzd);

  // 3. Droit de Douane (DD)
  const ddAmount = roundToCent(cafDzd * (ddRate / 100));

  // 4. Droit Additionnel Provisoire de Sauvegarde (DAPS)
  const dapsAmount = roundToCent(cafDzd * (dapsRate / 100));

  // 5. Contribution de Solidarité (CS 2% sur CAF pour la CNR)
  const csAmount = roundToCent(cafDzd * (csRate / 100));

  // 6. Taxe sur la Valeur Ajoutée (TVA)
  // Assiette TVA selon le Code des Douanes Algérien = Valeur CAF + DD + DAPS
  const tvaBase = roundToCent(cafDzd + ddAmount + dapsAmount);
  const tvaAmount = roundToCent(tvaBase * (tvaRate / 100));

  // 7. Total Quittance Trésor Public (Droits & Taxes Douaniers)
  const totalDutiesAndTaxes = roundToCent(ddAmount + dapsAmount + csAmount + tvaAmount + computerFee);

  // 8. Coût de revient estimé (Marchandise dédouanée)
  const totalLandedCost = roundToCent(cafDzd + totalDutiesAndTaxes);

  // 9. Taux effectif de taxation douanière
  const effectiveTaxRate = cafDzd > 0 ? roundToCent((totalDutiesAndTaxes / cafDzd) * 100) : 0;

  return {
    invoiceValueDzd,
    freightDzd,
    insuranceDzd,
    cafDzd,
    ddRate,
    ddAmount,
    dapsRate,
    dapsAmount,
    csRate,
    csAmount,
    tvaRate,
    tvaBase,
    tvaAmount,
    computerFee,
    totalDutiesAndTaxes,
    totalLandedCost,
    effectiveTaxRate,
  };
}

export interface QuoteMetadata {
  fileNumber?: string | null;
  clientName?: string | null;
  goodsDescription?: string | null;
  firmName?: string | null;
  locale: 'fr' | 'ar';
}

/**
 * Builds a clear, professional customs quotation summary in French or Arabic
 * that transit agents can copy, send to clients, or attach to estimates.
 */
export function formatCustomsQuoteText(
  input: DutyCalculationInput,
  result: DutyCalculationResult,
  meta: QuoteMetadata
): string {
  const isAr = meta.locale === 'ar';
  const firm = meta.firmName || (isAr ? 'مكتب العبور الجمركي' : 'Cabinet de Transit');
  const lines: string[] = [];

  if (isAr) {
    lines.push(`📑 *محاكاة تقديرية للحقوق والرسوم الجمركية*`);
    lines.push(`🏢 *${firm}*`);
    lines.push(`─────────────────────────`);
    if (meta.clientName) lines.push(`👤 *العميل:* ${meta.clientName}`);
    if (meta.fileNumber) lines.push(`📁 *الملف:* ${meta.fileNumber}`);
    if (meta.goodsDescription) lines.push(`📦 *البضاعة:* ${meta.goodsDescription}`);
    lines.push(`─────────────────────────`);
    lines.push(`*1. القيمة الجمركية (CAF):*`);
    lines.push(`• قيمة الفاتورة: ${input.invoiceAmount} ${input.currency} (سعر الصرف: ${input.exchangeRate})`);
    lines.push(`• القيمة بالدينار: ${formatMoney(result.invoiceValueDzd, 'ar')}`);
    if (result.freightDzd > 0) lines.push(`• مصاريف الشحن: ${formatMoney(result.freightDzd, 'ar')}`);
    if (result.insuranceDzd > 0) lines.push(`• التأمين: ${formatMoney(result.insuranceDzd, 'ar')}`);
    lines.push(`👉 *إجمالي القيمة CAF:* ${formatMoney(result.cafDzd, 'ar')}`);
    lines.push(``);
    lines.push(`*2. تفاصيل الرسوم الجمركية (الخزينة العمومية):*`);
    lines.push(`• الحقوق الجمركية (DD ${result.ddRate}%): ${formatMoney(result.ddAmount, 'ar')}`);
    if (result.dapsAmount > 0) {
      lines.push(`• رسم الحماية المؤقت (DAPS ${result.dapsRate}%): ${formatMoney(result.dapsAmount, 'ar')}`);
    }
    if (result.csAmount > 0) {
      lines.push(`• مساهمة التضامن (CS ${result.csRate}%): ${formatMoney(result.csAmount, 'ar')}`);
    }
    lines.push(`• الرسم على القيمة المضافة (TVA ${result.tvaRate}%): ${formatMoney(result.tvaAmount, 'ar')}`);
    lines.push(`• الرسم الإعلامي الآلي (RID): ${formatMoney(result.computerFee, 'ar')}`);
    lines.push(`─────────────────────────`);
    lines.push(`💰 *إجمالي الرسوم الجمركية الواجبة للدفع:*`);
    lines.push(`👉 *${formatMoney(result.totalDutiesAndTaxes, 'ar')}*`);
    lines.push(`📊 نسبة الضرائب الإجمالية: ${formatPercentage(result.effectiveTaxRate / 100, 'ar', 1)}`);
    lines.push(`📦 التكلفة الإجمالية التقديرية للبضاعة: ${formatMoney(result.totalLandedCost, 'ar')}`);
    lines.push(`─────────────────────────`);
    lines.push(`⚠️ _ملاحظة: هذا الحساب تقديري بناءً على التعريفة الجمركية الجزائرية المعمول بها._`);
  } else {
    lines.push(`📑 *SIMULATION DES DROITS ET TAXES DE DOUANE*`);
    lines.push(`🏢 *${firm}*`);
    lines.push(`─────────────────────────`);
    if (meta.clientName) lines.push(`👤 *Client:* ${meta.clientName}`);
    if (meta.fileNumber) lines.push(`📁 *Dossier:* ${meta.fileNumber}`);
    if (meta.goodsDescription) lines.push(`📦 *Marchandise:* ${meta.goodsDescription}`);
    lines.push(`─────────────────────────`);
    lines.push(`*1. Assiette de la Valeur en Douane (CAF):*`);
    lines.push(`• Montant Facture: ${input.invoiceAmount} ${input.currency} (Taux de change: ${input.exchangeRate})`);
    lines.push(`• Valeur en Dinar: ${formatMoney(result.invoiceValueDzd, 'fr')}`);
    if (result.freightDzd > 0) lines.push(`• Fret: ${formatMoney(result.freightDzd, 'fr')}`);
    if (result.insuranceDzd > 0) lines.push(`• Assurance: ${formatMoney(result.insuranceDzd, 'fr')}`);
    lines.push(`👉 *Valeur CAF Totale:* ${formatMoney(result.cafDzd, 'fr')}`);
    lines.push(``);
    lines.push(`*2. Décompte de la Quittance Trésor Public:*`);
    lines.push(`• Droit de Douane (DD ${result.ddRate}%) : ${formatMoney(result.ddAmount, 'fr')}`);
    if (result.dapsAmount > 0) {
      lines.push(`• Droit de Sauvegarde (DAPS ${result.dapsRate}%) : ${formatMoney(result.dapsAmount, 'fr')}`);
    }
    if (result.csAmount > 0) {
      lines.push(`• Contribution Solidarité (CS ${result.csRate}%) : ${formatMoney(result.csAmount, 'fr')}`);
    }
    lines.push(`• TVA (${result.tvaRate}%) : ${formatMoney(result.tvaAmount, 'fr')} (Assiette: ${formatMoney(result.tvaBase, 'fr')})`);
    lines.push(`• Redevance Informatique (RID) : ${formatMoney(result.computerFee, 'fr')}`);
    lines.push(`─────────────────────────`);
    lines.push(`💰 *TOTAL QUITTANCE TRÉSOR PUBLIC (À PAYER) :*`);
    lines.push(`👉 *${formatMoney(result.totalDutiesAndTaxes, 'fr')}*`);
    lines.push(`📊 Taux effectif de taxation : ${formatPercentage(result.effectiveTaxRate / 100, 'fr', 1)}`);
    lines.push(`📦 Coût de revient estimé de la marchandise : ${formatMoney(result.totalLandedCost, 'fr')}`);
    lines.push(`─────────────────────────`);
    lines.push(`⚠️ _Remarque : Simulation indicative soumise à vérification selon le Tarif Officiel des Douanes Algériennes._`);
  }

  return lines.join('\n');
}
