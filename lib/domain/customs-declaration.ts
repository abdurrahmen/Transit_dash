/**
 * Algerian Customs Declaration (D10) Domain & Export System
 * (ALCES - Algerian Customs Electronic System & SIGAD)
 * 
 * Generates official customs data structures, XML electronic declarations,
 * CSV data interchange files, and technical summary sheets for Algerian transit.
 */

import { formatMoney } from '@/lib/format/money';
import { formatDate } from '@/lib/format/dates';
import { formatNumber } from '@/lib/format/numbers';

export interface CustomsOffice {
  code: string;
  nameFr: string;
  nameAr: string;
  portMatch?: string;
}

export const CUSTOMS_OFFICES: CustomsOffice[] = [
  { code: '1600', nameFr: "Port d'Alger Principal (EPAL)", nameAr: 'ميناء الجزائر الرئيسي', portMatch: 'alger' },
  { code: '1610', nameFr: 'Alger Port Marchandises', nameAr: 'ميناء الجزائر بضائع', portMatch: 'alger' },
  { code: '1630', nameFr: 'Alger Aéroport Fret (Houari Boumediene)', nameAr: 'شحن مطار الجزائر هواري بومدين', portMatch: 'aeroport' },
  { code: '3100', nameFr: "Port d'Oran (EPO)", nameAr: 'ميناء وهران', portMatch: 'oran' },
  { code: '0600', nameFr: 'Port de Béjaïa (EPB)', nameAr: 'ميناء بجاية', portMatch: 'bejaia' },
  { code: '2100', nameFr: 'Port de Skikda (EPS)', nameAr: 'ميناء سكيكدة', portMatch: 'skikda' },
  { code: '2300', nameFr: "Port d'Annaba (EPAN)", nameAr: 'ميناء عنابة', portMatch: 'annaba' },
  { code: '2700', nameFr: 'Port de Mostaganem', nameAr: 'ميناء مستغانم', portMatch: 'mostaganem' },
  { code: '3500', nameFr: 'Port de Djendjen (Jijel)', nameAr: 'ميناء جن جن (جيجل)', portMatch: 'jijel' },
  { code: '1900', nameFr: 'Sétif Zone Sous Douane', nameAr: 'المنطقة الجمركية سطيف', portMatch: 'setif' },
  { code: '2500', nameFr: 'Constantine Fret', nameAr: 'شحن قسنطينة', portMatch: 'constantine' },
  { code: '0900', nameFr: 'Blida Zone Sous Douane', nameAr: 'المنطقة الجمركية البليدة', portMatch: 'blida' },
];

export interface D10ClientInfo {
  name: string;
  legalForm?: string | null;
  nif?: string | null;
  nis?: string | null;
  tradeRegisterNo?: string | null;
  taxArticle?: string | null;
  address?: string | null;
  city?: string | null;
  wilaya?: string | null;
  phone?: string | null;
}

export interface D10FirmInfo {
  name: string;
  licenceReference?: string | null;
  address?: string | null;
  city?: string | null;
  phone?: string | null;
}

export interface D10TransportInfo {
  mode: string;
  modeCode: string;
  vesselName?: string | null;
  shippingLine?: string | null;
  billOfLadingNo?: string | null;
  loadingPort?: string | null;
  dischargePort?: string | null;
  arrivedOn?: string | null;
  deliveryOrderNo?: string | null;
  deliveryOrderReceivedOn?: string | null;
  domiciliationBank?: string | null;
  domiciliationRef?: string | null;
}

export interface D10ContainerInfo {
  containerNo: string;
  containerType?: string | null;
  sealNo?: string | null;
  weightKg?: number | null;
}

export interface D10ItemInfo {
  itemNo: number;
  description: string;
  hsCode: string;
  productFamily?: string | null;
  originCountry?: string | null;
  invoiceCurrency?: string | null;
  invoiceAmount?: number | null;
  cafDzd?: number | null;
  grossWeightKg?: number | null;
  netWeightKg?: number | null;
  packageCount?: number | null;
  ddRate?: number | null;
  tvaRate?: number | null;
}

export interface CustomsDeclarationData {
  fileId: string;
  fileNumber: string;
  declarationNo?: string | null;
  declarationStatus: string;
  declarationLodgedOn?: string | null;
  customsChannel?: string | null;
  regimeCode: string;
  regimeLabelFr: string;
  regimeLabelAr: string;
  customsOffice: CustomsOffice;
  client: D10ClientInfo;
  declarant: D10FirmInfo;
  transport: D10TransportInfo;
  containers: D10ContainerInfo[];
  items: D10ItemInfo[];
  summary: {
    totalContainers: number;
    totalGrossWeightKg: number;
    totalInvoiceAmount?: number | null;
    invoiceCurrency?: string | null;
    estimatedCafDzd?: number | null;
  };
}

export interface D10ValidationIssue {
  field: string;
  severity: 'error' | 'warning';
  messageFr: string;
  messageAr: string;
}

export interface D10ValidationResult {
  isValid: boolean;
  hasWarnings: boolean;
  errors: D10ValidationIssue[];
  warnings: D10ValidationIssue[];
}

/**
 * Resolves a customs office based on the discharge port or default to 1600.
 */
export function resolveCustomsOffice(dischargePort?: string | null): CustomsOffice {
  if (!dischargePort) {
    return CUSTOMS_OFFICES[0];
  }
  const clean = dischargePort
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  const matched = CUSTOMS_OFFICES.find((o) => {
    if (o.portMatch && clean.includes(o.portMatch)) return true;
    const nameNorm = o.nameFr
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    return nameNorm.includes(clean) || clean.includes(nameNorm);
  });
  return matched || CUSTOMS_OFFICES[0];
}

/**
 * Validates whether a file has all required fields to form a valid D10 declaration in ALCES / SIGAD.
 */
export function validateD10Declaration(data: CustomsDeclarationData): D10ValidationResult {
  const errors: D10ValidationIssue[] = [];
  const warnings: D10ValidationIssue[] = [];

  // 1. Mandatory Importer NIF (15 digits required in Algerian Customs)
  if (!data.client.nif || !data.client.nif.trim()) {
    errors.push({
      field: 'client.nif',
      severity: 'error',
      messageFr: 'NIF importateur manquant (15 chiffres obligatoires pour ALCES/SIGAD).',
      messageAr: 'رقم التعريف الجبائي (NIF) للمستورد مفقود (15 رقماً إجبارياً للجمارك).',
    });
  }

  // 2. Mandatory Bill of Lading (B/L)
  if (!data.transport.billOfLadingNo || !data.transport.billOfLadingNo.trim()) {
    errors.push({
      field: 'transport.billOfLadingNo',
      severity: 'error',
      messageFr: 'Numéro de connaissement maritime (B/L) manquant.',
      messageAr: 'رقم بوليصة الشحن البحري (B/L) مفقود.',
    });
  }

  // 3. Mandatory Invoice
  if (!data.summary.totalInvoiceAmount || data.summary.totalInvoiceAmount <= 0) {
    errors.push({
      field: 'invoice.amount',
      severity: 'error',
      messageFr: 'Montant de la facture commerciale non renseigné.',
      messageAr: 'مبلغ الفاتورة التجارية غير محدد.',
    });
  }

  // 4. Delivery Order (BAD) warning if arrived
  if (data.transport.arrivedOn && !data.transport.deliveryOrderNo) {
    warnings.push({
      field: 'transport.deliveryOrderNo',
      severity: 'warning',
      messageFr: "Bon à Délivrer (BAD) non encore enregistré pour ce navire arrivé.",
      messageAr: 'إذن التسليم (BAD) لم يسجل بعد لهذه الباخرة الواصلة.',
    });
  }

  // 5. Importer Secondary Tax IDs
  if (!data.client.tradeRegisterNo || !data.client.taxArticle) {
    warnings.push({
      field: 'client.tradeRegisterNo',
      severity: 'warning',
      messageFr: "Informations fiscales secondaires manquantes (RC ou Article d'imposition).",
      messageAr: 'معلومات جبائية تكميلية مفقودة (السجل التجاري أو رقم المادة).',
    });
  }

  // 6. Declarant Customs Licence
  if (!data.declarant.licenceReference) {
    warnings.push({
      field: 'declarant.licenceReference',
      severity: 'warning',
      messageFr: "Agrément déclarant en douane non renseigné sur la fiche du cabinet.",
      messageAr: 'رقم اعتماد مصرح الجمارك غير مسجل في ملف المكتب.',
    });
  }

  // 7. Container Seal Numbers
  const unsealedContainers = data.containers.filter((c) => !c.sealNo || !c.sealNo.trim());
  if (unsealedContainers.length > 0) {
    warnings.push({
      field: 'containers.sealNo',
      severity: 'warning',
      messageFr: `${unsealedContainers.length} conteneur(s) sans numéro de scellé/plomb.`,
      messageAr: `${unsealedContainers.length} حاوية بدون رقم رصاص الجمارك/الختم.`,
    });
  }

  // 8. Bank Domiciliation
  if (!data.transport.domiciliationRef) {
    warnings.push({
      field: 'transport.domiciliationRef',
      severity: 'warning',
      messageFr: "Référence de domiciliation bancaire non renseignée.",
      messageAr: 'مرجع التوطين البنكي غير مسجل.',
    });
  }

  return {
    isValid: errors.length === 0,
    hasWarnings: warnings.length > 0,
    errors,
    warnings,
  };
}

/**
 * Escapes special XML characters (&, <, >, ", ').
 */
function escapeXml(unsafe: string | number | null | undefined): string {
  if (unsafe === null || unsafe === undefined) return '';
  const str = String(unsafe);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Generates an official ALCES-compliant electronic XML declaration string.
 */
export function generateAlcesXml(data: CustomsDeclarationData): string {
  const office = data.customsOffice;
  const client = data.client;
  const declarant = data.declarant;
  const transport = data.transport;
  const summary = data.summary;

  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<DeclarationD10 xmlns="urn:douane:alces:declaration:v1" version="1.0">',
    '  <Entete>',
    `    <NumeroDossier>${escapeXml(data.fileNumber)}</NumeroDossier>`,
    `    <NumeroDeclaration>${escapeXml(data.declarationNo || 'EN_ATTENTE')}</NumeroDeclaration>`,
    `    <StatutDeclaration>${escapeXml(data.declarationStatus)}</StatutDeclaration>`,
    `    <BureauDouane code="${escapeXml(office.code)}">${escapeXml(office.nameFr)}</BureauDouane>`,
    `    <RegimeDouanier code="${escapeXml(data.regimeCode)}">${escapeXml(data.regimeLabelFr)}</RegimeDouanier>`,
    `    <DateDepot>${escapeXml(data.declarationLodgedOn || '')}</DateDepot>`,
    `    <CircuitDouanier>${escapeXml(data.customsChannel || 'non_attribue')}</CircuitDouanier>`,
    '  </Entete>',
    '  <Declarant>',
    `    <RaisonSociale>${escapeXml(declarant.name)}</RaisonSociale>`,
    `    <NumeroAgrement>${escapeXml(declarant.licenceReference || '')}</NumeroAgrement>`,
    `    <Adresse>${escapeXml(declarant.address || '')}</Adresse>`,
    `    <Ville>${escapeXml(declarant.city || '')}</Ville>`,
    `    <Telephone>${escapeXml(declarant.phone || '')}</Telephone>`,
    '  </Declarant>',
    '  <ImportateurDestinataire>',
    `    <RaisonSociale>${escapeXml(client.name)}</RaisonSociale>`,
    `    <FormeJuridique>${escapeXml(client.legalForm || '')}</FormeJuridique>`,
    `    <NIF>${escapeXml(client.nif || '')}</NIF>`,
    `    <NIS>${escapeXml(client.nis || '')}</NIS>`,
    `    <RegistreCommerce>${escapeXml(client.tradeRegisterNo || '')}</RegistreCommerce>`,
    `    <ArticleImposition>${escapeXml(client.taxArticle || '')}</ArticleImposition>`,
    `    <Adresse>${escapeXml(client.address || '')}</Adresse>`,
    `    <Ville>${escapeXml(client.city || '')}</Ville>`,
    `    <Wilaya>${escapeXml(client.wilaya || '')}</Wilaya>`,
    `    <Telephone>${escapeXml(client.phone || '')}</Telephone>`,
    '  </ImportateurDestinataire>',
    '  <Transport>',
    `    <ModeTransport code="${escapeXml(transport.modeCode)}">${escapeXml(transport.mode)}</ModeTransport>`,
    `    <Navire>${escapeXml(transport.vesselName || '')}</Navire>`,
    `    <ArmateurAgent>${escapeXml(transport.shippingLine || '')}</ArmateurAgent>`,
    `    <ConnaissementBL>${escapeXml(transport.billOfLadingNo || '')}</ConnaissementBL>`,
    `    <PortChargement>${escapeXml(transport.loadingPort || '')}</PortChargement>`,
    `    <PortDechargement>${escapeXml(transport.dischargePort || '')}</PortDechargement>`,
    `    <DateArriveeNavire>${escapeXml(transport.arrivedOn || '')}</DateArriveeNavire>`,
    '    <BonADelivrer>',
    `      <NumeroBAD>${escapeXml(transport.deliveryOrderNo || '')}</NumeroBAD>`,
    `      <DateDelivrance>${escapeXml(transport.deliveryOrderReceivedOn || '')}</DateDelivrance>`,
    '    </BonADelivrer>',
    '    <DomiciliationBancaire>',
    `      <Banque>${escapeXml(transport.domiciliationBank || '')}</Banque>`,
    `      <NumeroDomiciliation>${escapeXml(transport.domiciliationRef || '')}</NumeroDomiciliation>`,
    '    </DomiciliationBancaire>',
    '  </Transport>',
    '  <FacturationValeur>',
    `    <Devise>${escapeXml(summary.invoiceCurrency || 'EUR')}</Devise>`,
    `    <MontantFactureDevise>${summary.totalInvoiceAmount ? summary.totalInvoiceAmount.toFixed(2) : '0.00'}</MontantFactureDevise>`,
    `    <ValeurCafEstimeeDzd>${summary.estimatedCafDzd ? summary.estimatedCafDzd.toFixed(2) : '0.00'}</ValeurCafEstimeeDzd>`,
    '  </FacturationValeur>',
    `  <Conteneurs total="${data.containers.length}">`,
  ];

  data.containers.forEach((c) => {
    lines.push('    <Conteneur>');
    lines.push(`      <Numero>${escapeXml(c.containerNo)}</Numero>`);
    lines.push(`      <TypeFormat>${escapeXml(c.containerType || '40_HC')}</TypeFormat>`);
    lines.push(`      <NumeroPlomb>${escapeXml(c.sealNo || '')}</NumeroPlomb>`);
    lines.push(`      <PoidsBrutKg>${c.weightKg ?? 0}</PoidsBrutKg>`);
    lines.push('    </Conteneur>');
  });

  lines.push('  </Conteneurs>');
  lines.push(`  <Articles total="${data.items.length}">`);

  data.items.forEach((item) => {
    lines.push(`    <Article numero="${item.itemNo}">`);
    lines.push(`      <DesignationCommerciale>${escapeXml(item.description)}</DesignationCommerciale>`);
    lines.push(`      <PositionTarifaireSH>${escapeXml(item.hsCode)}</PositionTarifaireSH>`);
    lines.push(`      <FamilleProduit>${escapeXml(item.productFamily || '')}</FamilleProduit>`);
    lines.push(`      <PaysOrigine>${escapeXml(item.originCountry || '')}</PaysOrigine>`);
    lines.push(`      <PoidsBrutKg>${item.grossWeightKg ?? 0}</PoidsBrutKg>`);
    lines.push(`      <PoidsNetKg>${item.netWeightKg ?? 0}</PoidsNetKg>`);
    lines.push(`      <NombreColis>${item.packageCount ?? 1}</NombreColis>`);
    lines.push(`      <ValeurDevise devise="${escapeXml(item.invoiceCurrency || 'EUR')}">${item.invoiceAmount ? item.invoiceAmount.toFixed(2) : '0.00'}</ValeurDevise>`);
    lines.push(`      <ValeurCafDzd>${item.cafDzd ? item.cafDzd.toFixed(2) : '0.00'}</ValeurCafDzd>`);
    lines.push(`      <TauxDroitsDouane>${item.ddRate ?? 5}</TauxDroitsDouane>`);
    lines.push(`      <TauxTvaDouaniere>${item.tvaRate ?? 19}</TauxTvaDouaniere>`);
    lines.push('    </Article>');
  });

  lines.push('  </Articles>');
  lines.push('</DeclarationD10>');
  lines.push('');

  return lines.join('\n');
}

/**
 * Escapes a cell for Algerian SIGAD semicolon-delimited CSV format.
 */
function escapeCsvCell(val: unknown): string {
  if (val === null || val === undefined) return '';
  let str = String(val).trim();
  // Formula injection guard
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(';') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    str = `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates an official SIGAD CSV data interchange file (Semicolon, UTF-8 BOM, CRLF).
 */
export function generateSigadCsv(data: CustomsDeclarationData): string {
  const rows: string[][] = [];

  // Section 1: En-tête de déclaration
  rows.push(['# TYPE', 'ALCES_SIGAD_D10_DECLARATION']);
  rows.push(['DOSSIER_REF', data.fileNumber]);
  rows.push(['DECLARATION_NO', data.declarationNo || 'EN_ATTENTE']);
  rows.push(['STATUT', data.declarationStatus]);
  rows.push(['BUREAU_CODE', data.customsOffice.code]);
  rows.push(['BUREAU_NOM', data.customsOffice.nameFr]);
  rows.push(['REGIME_CODE', data.regimeCode]);
  rows.push(['REGIME_LIBELLE', data.regimeLabelFr]);
  rows.push(['CIRCUIT_DOUANIER', data.customsChannel || 'NON_ATTRIBUE']);
  rows.push(['DATE_DEPOT', data.declarationLodgedOn || '']);
  rows.push([]);

  // Section 2: Déclarant en douane & Importateur
  rows.push(['# SECTION', 'PARTIES_PRENANTES']);
  rows.push(['DECLARANT_CABINET', data.declarant.name]);
  rows.push(['DECLARANT_AGREMENT', data.declarant.licenceReference || '']);
  rows.push(['DECLARANT_TEL', data.declarant.phone || '']);
  rows.push(['IMPORTATEUR_NOM', data.client.name]);
  rows.push(['IMPORTATEUR_FORME', data.client.legalForm || '']);
  rows.push(['IMPORTATEUR_NIF', data.client.nif || '']);
  rows.push(['IMPORTATEUR_NIS', data.client.nis || '']);
  rows.push(['IMPORTATEUR_RC', data.client.tradeRegisterNo || '']);
  rows.push(['IMPORTATEUR_AI', data.client.taxArticle || '']);
  rows.push(['IMPORTATEUR_ADRESSE', `${data.client.address || ''} ${data.client.city || ''} ${data.client.wilaya || ''}`.trim()]);
  rows.push(['IMPORTATEUR_TEL', data.client.phone || '']);
  rows.push([]);

  // Section 3: Transport & Manifeste
  rows.push(['# SECTION', 'TRANSPORT_MANIFESTE']);
  rows.push(['MODE_TRANSPORT', data.transport.mode]);
  rows.push(['NAVIRE', data.transport.vesselName || '']);
  rows.push(['ARMATEUR', data.transport.shippingLine || '']);
  rows.push(['CONNAISSEMENT_BL', data.transport.billOfLadingNo || '']);
  rows.push(['PORT_CHARGEMENT', data.transport.loadingPort || '']);
  rows.push(['PORT_DECHARGEMENT', data.transport.dischargePort || '']);
  rows.push(['DATE_ARRIVEE', data.transport.arrivedOn || '']);
  rows.push(['BAD_NUMERO', data.transport.deliveryOrderNo || '']);
  rows.push(['BAD_DATE', data.transport.deliveryOrderReceivedOn || '']);
  rows.push(['BANQUE_DOMICILIATION', data.transport.domiciliationBank || '']);
  rows.push(['REF_DOMICILIATION', data.transport.domiciliationRef || '']);
  rows.push([]);

  // Section 4: Liste des conteneurs
  rows.push(['# SECTION', 'CONTENEURS']);
  rows.push(['CONTAINER_NO', 'TYPE', 'SEAL_NO', 'POIDS_BRUT_KG']);
  data.containers.forEach((c) => {
    rows.push([
      c.containerNo,
      c.containerType || '40_HC',
      c.sealNo || '',
      c.weightKg ? String(c.weightKg) : '0',
    ]);
  });
  rows.push([]);

  // Section 5: Articles de la déclaration
  rows.push(['# SECTION', 'ARTICLES_DECLARATION']);
  rows.push([
    'ARTICLE_NO',
    'DESIGNATION',
    'POSITION_SH',
    'ORIGINE',
    'POIDS_BRUT_KG',
    'POIDS_NET_KG',
    'NB_COLIS',
    'DEVISE',
    'VALEUR_DEVISE',
    'VALEUR_CAF_DZD',
    'TAUX_DD_PCT',
    'TAUX_TVA_PCT',
  ]);
  data.items.forEach((item) => {
    rows.push([
      String(item.itemNo),
      item.description,
      item.hsCode,
      item.originCountry || '',
      item.grossWeightKg ? String(item.grossWeightKg) : '0',
      item.netWeightKg ? String(item.netWeightKg) : '0',
      item.packageCount ? String(item.packageCount) : '1',
      item.invoiceCurrency || 'EUR',
      item.invoiceAmount ? item.invoiceAmount.toFixed(2) : '0.00',
      item.cafDzd ? item.cafDzd.toFixed(2) : '0.00',
      String(item.ddRate ?? 5),
      String(item.tvaRate ?? 19),
    ]);
  });

  const lines = rows.map((r) => r.map(escapeCsvCell).join(';'));
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

/**
 * Formats a clean technical D10 declaration summary sheet for printing or clipboard copy.
 */
export function formatD10TechnicalSheet(data: CustomsDeclarationData, locale: 'fr' | 'ar' = 'fr'): string {
  const isAr = locale === 'ar';

  if (isAr) {
    const lines: string[] = [];
    lines.push('====================================================');
    lines.push(`🇩🇿 بطاقة البيانات الجمركية - تصريح مفصل (D10) ALCES / SIGAD`);
    lines.push('====================================================');
    lines.push(`• رقم الملف: ${data.fileNumber}`);
    lines.push(`• رقم التصريح الجمركي: ${data.declarationNo || 'قيد المعالجة'}`);
    lines.push(`• مكتب الجمارك: ${data.customsOffice.nameAr} (الرمز: ${data.customsOffice.code})`);
    lines.push(`• النظام الجمركي: ${data.regimeLabelAr} (الرمز: ${data.regimeCode})`);
    if (data.customsChannel) {
      lines.push(`• المسار الجمركي: ${data.customsChannel.toUpperCase()}`);
    }
    lines.push('');
    lines.push('----------------------------------------------------');
    lines.push('🏢 المستورد / صاحب البضاعة:');
    lines.push(`• الاسم / الشركة: ${data.client.name} (${data.client.legalForm || 'SARL'})`);
    lines.push(`• رقم التعريف الجبائي (NIF): ${data.client.nif || 'غير محدد'}`);
    lines.push(`• رقم السجل التجاري (RC): ${data.client.tradeRegisterNo || 'غير محدد'}`);
    lines.push(`• رقم التعريف الإحصائي (NIS): ${data.client.nis || 'غير محدد'}`);
    lines.push(`• رقم المادة الجبائية (AI): ${data.client.taxArticle || 'غير محدد'}`);
    lines.push(`• العنوان: ${data.client.address || ''} ${data.client.city || ''}`);
    lines.push('');
    lines.push('----------------------------------------------------');
    lines.push('🚢 النقل والبيان البحري:');
    lines.push(`• الباخرة / الرحلة: ${data.transport.vesselName || 'غير محدد'}`);
    lines.push(`• التوكيل الملاحي / الوكيل: ${data.transport.shippingLine || 'غير محدد'}`);
    lines.push(`• بوليصة الشحن (B/L): ${data.transport.billOfLadingNo || 'غير محدد'}`);
    lines.push(`• ميناء الشحن: ${data.transport.loadingPort || 'غير محدد'}`);
    lines.push(`• ميناء التفريغ: ${data.transport.dischargePort || 'غير محدد'}`);
    lines.push(`• تاريخ الوصول: ${data.transport.arrivedOn ? formatDate(data.transport.arrivedOn, 'short') : 'غير محدد'}`);
    lines.push(`• إذن التسليم (BAD): ${data.transport.deliveryOrderNo || 'غير مسجل'} (بتاريخ: ${data.transport.deliveryOrderReceivedOn ? formatDate(data.transport.deliveryOrderReceivedOn, 'short') : '—'})`);
    lines.push(`• التوطين البنكي: ${data.transport.domiciliationBank || '—'} (مرجع: ${data.transport.domiciliationRef || '—'})`);
    lines.push('');
    lines.push('----------------------------------------------------');
    lines.push('📦 الحاويات والطرود:');
    lines.push(`• العدد الإجمالي: ${data.containers.length} حاوية`);
    lines.push(`• الوزن الإجمالي: ${formatNumber(data.summary.totalGrossWeightKg, 'ar')} كغ`);
    data.containers.forEach((c, idx) => {
      lines.push(`  ${idx + 1}. [${c.containerNo}] نوع: ${c.containerType || '40_HC'} | رصاص: ${c.sealNo || 'بدون'} | وزن: ${c.weightKg ? formatNumber(c.weightKg, 'ar') + ' كغ' : '—'}`);
    });
    lines.push('');
    lines.push('----------------------------------------------------');
    lines.push('📋 المواد والبند التعريفي:');
    data.items.forEach((item) => {
      lines.push(`• مادة ${item.itemNo}: ${item.description}`);
      lines.push(`  - البند التعريفي (SH): ${item.hsCode}`);
      lines.push(`  - المصدر: ${item.originCountry || 'غير محدد'}`);
      if (item.invoiceAmount) {
        lines.push(`  - القيمة بالفاتورة: ${formatNumber(item.invoiceAmount, 'ar')} ${item.invoiceCurrency || 'EUR'}`);
      }
      if (item.cafDzd) {
        lines.push(`  - القيمة الجمركية المقدرة (CAF): ${formatMoney(item.cafDzd, 'ar')}`);
      }
    });
    lines.push('====================================================');
    return lines.join('\n');
  }

  // French (default)
  const lines: string[] = [];
  lines.push('====================================================');
  lines.push(`🇩🇿 FICHE TECHNIQUE DÉCLARATION D10 — ALCES / SIGAD`);
  lines.push('====================================================');
  lines.push(`• Dossier N° : ${data.fileNumber}`);
  lines.push(`• Déclaration Douane : ${data.declarationNo || 'EN ATTENTE D’ENREGISTREMENT'}`);
  lines.push(`• Bureau de dédouanement : ${data.customsOffice.nameFr} (Code : ${data.customsOffice.code})`);
  lines.push(`• Régime douanier : ${data.regimeLabelFr} (Code : ${data.regimeCode})`);
  if (data.customsChannel) {
    lines.push(`• Circuit douanier : ${data.customsChannel.toUpperCase()}`);
  }
  lines.push('');
  lines.push('----------------------------------------------------');
  lines.push('🏢 DESTINATAIRE / IMPORTATEUR :');
  lines.push(`• Raison Sociale : ${data.client.name} (${data.client.legalForm || 'SARL'})`);
  lines.push(`• NIF (15 chiffres) : ${data.client.nif || 'NON RENSEIGNÉ'}`);
  lines.push(`• Registre de Commerce (RC) : ${data.client.tradeRegisterNo || '—'}`);
  lines.push(`• Statistique (NIS) : ${data.client.nis || '—'}`);
  lines.push(`• Article d\'Imposition (AI) : ${data.client.taxArticle || '—'}`);
  lines.push(`• Adresse : ${data.client.address || ''} ${data.client.city || ''}`);
  lines.push('');
  lines.push('----------------------------------------------------');
  lines.push('🚢 TRANSPORT & MANIFESTE :');
  lines.push(`• Mode : ${data.transport.mode}`);
  lines.push(`• Navire : ${data.transport.vesselName || '—'}`);
  lines.push(`• Armateur / Agent : ${data.transport.shippingLine || '—'}`);
  lines.push(`• Connaissement (B/L) : ${data.transport.billOfLadingNo || 'NON RENSEIGNÉ'}`);
  lines.push(`• Port de chargement : ${data.transport.loadingPort || '—'}`);
  lines.push(`• Port de déchargement : ${data.transport.dischargePort || '—'}`);
  lines.push(`• Date d\'arrivée navire : ${data.transport.arrivedOn ? formatDate(data.transport.arrivedOn, 'short') : '—'}`);
  lines.push(`• Bon à Délivrer (BAD) : ${data.transport.deliveryOrderNo || 'En attente'} (du : ${data.transport.deliveryOrderReceivedOn ? formatDate(data.transport.deliveryOrderReceivedOn, 'short') : '—'})`);
  lines.push(`• Domiciliation bancaire : ${data.transport.domiciliationBank || '—'} (Réf : ${data.transport.domiciliationRef || '—'})`);
  lines.push('');
  lines.push('----------------------------------------------------');
  lines.push('📦 CONTENEURS & COLISAGE :');
  lines.push(`• Total : ${data.containers.length} conteneur(s)`);
  lines.push(`• Poids brut total : ${formatNumber(data.summary.totalGrossWeightKg, 'fr')} kg`);
  data.containers.forEach((c, idx) => {
    lines.push(`  ${idx + 1}. [${c.containerNo}] Format : ${c.containerType || '40_HC'} | Plomb : ${c.sealNo || 'SANS PLOMB'} | Poids : ${c.weightKg ? formatNumber(c.weightKg, 'fr') + ' kg' : '—'}`);
  });
  lines.push('');
  lines.push('----------------------------------------------------');
  lines.push('📋 ARTICLES & VALEURS :');
  data.items.forEach((item) => {
    lines.push(`• Article ${item.itemNo} : ${item.description}`);
    lines.push(`  - Position Tarifaire (SH) : ${item.hsCode}`);
    lines.push(`  - Pays d\'origine : ${item.originCountry || '—'}`);
    if (item.invoiceAmount) {
      lines.push(`  - Valeur Facture : ${formatNumber(item.invoiceAmount, 'fr')} ${item.invoiceCurrency || 'EUR'}`);
    }
    if (item.cafDzd) {
      lines.push(`  - Valeur CAF estimée : ${formatMoney(item.cafDzd, 'fr')}`);
    }
  });
  lines.push('====================================================');
  return lines.join('\n');
}
