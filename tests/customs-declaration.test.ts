import { describe, it, expect } from 'vitest';
import {
  CUSTOMS_OFFICES,
  resolveCustomsOffice,
  validateD10Declaration,
  generateAlcesXml,
  generateSigadCsv,
  formatD10TechnicalSheet,
  type CustomsDeclarationData,
} from '../lib/domain/customs-declaration';

const sampleDeclarationData: CustomsDeclarationData = {
  fileId: '6be3a528-19b0-4e8f-8989-f5614d31d722',
  fileNumber: 'DK-2026-001',
  declarationNo: 'DECL-2026-08942',
  declarationStatus: 'lodged',
  declarationLodgedOn: '2026-11-25',
  customsChannel: 'orange',
  regimeCode: '10',
  regimeLabelFr: 'Mise à la consommation directe (D10)',
  regimeLabelAr: 'وضع للاستهلاك المباشر (D10)',
  customsOffice: CUSTOMS_OFFICES[0], // Port d'Alger Principal (1600)
  client: {
    name: 'SARL Méditerranée Import-Export',
    legalForm: 'SARL',
    nif: '002416098765432',
    nis: '00241609876543201',
    tradeRegisterNo: '16/00-1234567B22',
    taxArticle: '16120458900',
    address: '14 Rue Didouche Mourad',
    city: 'Alger Centre',
    wilaya: 'Alger',
    phone: '+213 550 12 34 56',
  },
  declarant: {
    name: 'SARL DK TRANSIT',
    licenceReference: 'AGR-DOUANE-2021/458',
    address: 'Zone Portuaire, Alger',
    city: 'Alger',
    phone: '+213 21 00 00 00',
  },
  transport: {
    mode: 'Maritime',
    modeCode: '1',
    vesselName: 'MSC SHANGHAI',
    shippingLine: 'MSC Mediterranean Shipping',
    billOfLadingNo: 'MEDU987654321',
    loadingPort: 'Ningbo, CN',
    dischargePort: "Port d'Alger",
    arrivedOn: '2026-11-20',
    deliveryOrderNo: 'BAD-MSC-2026-9812',
    deliveryOrderReceivedOn: '2026-11-22',
    domiciliationBank: 'BEA',
    domiciliationRef: 'DOM-2026-BEA-0892',
  },
  containers: [
    {
      containerNo: 'MSCU9876543',
      containerType: '40_HC',
      sealNo: 'SL-DZ-4401',
      weightKg: 26500,
    },
    {
      containerNo: 'CMAU1122334',
      containerType: '40_DV',
      sealNo: 'SL-DZ-8890',
      weightKg: 21800,
    },
  ],
  items: [
    {
      itemNo: 1,
      description: 'Pièces détachées industrielles & raccords',
      hsCode: '8481.80.00',
      productFamily: 'Pièces & Outillage',
      originCountry: 'Chine (CN)',
      invoiceCurrency: 'EUR',
      invoiceAmount: 45000,
      cafDzd: 6525000,
      grossWeightKg: 48300,
      netWeightKg: 44000,
      packageCount: 2,
      ddRate: 5,
      tvaRate: 19,
    },
  ],
  summary: {
    totalContainers: 2,
    totalGrossWeightKg: 48300,
    totalInvoiceAmount: 45000,
    invoiceCurrency: 'EUR',
    estimatedCafDzd: 6525000,
  },
};

describe('Customs Declaration D10 (ALCES / SIGAD)', () => {
  describe('resolveCustomsOffice', () => {
    it('resolves office matching port name', () => {
      expect(resolveCustomsOffice("Port d'Oran").code).toBe('3100');
      expect(resolveCustomsOffice('Béjaïa Terminal').code).toBe('0600');
      expect(resolveCustomsOffice('Skikda Port').code).toBe('2100');
    });

    it('defaults to Port d Alger 1600 if undefined or unknown', () => {
      expect(resolveCustomsOffice(null).code).toBe('1600');
      expect(resolveCustomsOffice('').code).toBe('1600');
      expect(resolveCustomsOffice('Inconnu').code).toBe('1600');
    });
  });

  describe('validateD10Declaration', () => {
    it('validates a complete declaration with no errors', () => {
      const result = validateD10Declaration(sampleDeclarationData);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('flags error if importer NIF is missing', () => {
      const incomplete = {
        ...sampleDeclarationData,
        client: { ...sampleDeclarationData.client, nif: '' },
      };
      const result = validateD10Declaration(incomplete);
      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.field === 'client.nif')).toBe(true);
    });

    it('flags error if Bill of Lading (B/L) is missing', () => {
      const incomplete = {
        ...sampleDeclarationData,
        transport: { ...sampleDeclarationData.transport, billOfLadingNo: null },
      };
      const result = validateD10Declaration(incomplete);
      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.field === 'transport.billOfLadingNo')).toBe(true);
    });

    it('warns if containers lack seal numbers', () => {
      const unsealed = {
        ...sampleDeclarationData,
        containers: [
          { ...sampleDeclarationData.containers[0], sealNo: '' },
        ],
      };
      const result = validateD10Declaration(unsealed);
      expect(result.hasWarnings).toBe(true);
      expect(result.warnings.some((w) => w.field === 'containers.sealNo')).toBe(true);
    });
  });

  describe('generateAlcesXml', () => {
    it('generates valid UTF-8 XML with required tags and escaping', () => {
      const xml = generateAlcesXml(sampleDeclarationData);
      expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
      expect(xml).toContain('<DeclarationD10 xmlns="urn:douane:alces:declaration:v1" version="1.0">');
      expect(xml).toContain('<NumeroDossier>DK-2026-001</NumeroDossier>');
      expect(xml).toContain('<BureauDouane code="1600">Port d&apos;Alger Principal (EPAL)</BureauDouane>');
      expect(xml).toContain('<NIF>002416098765432</NIF>');
      expect(xml).toContain('<ConnaissementBL>MEDU987654321</ConnaissementBL>');
      expect(xml).toContain('<Numero>MSCU9876543</Numero>');
      expect(xml).toContain('<PositionTarifaireSH>8481.80.00</PositionTarifaireSH>');
      expect(xml).toContain('</DeclarationD10>');
    });
  });

  describe('generateSigadCsv', () => {
    it('generates semicolon-delimited CSV with UTF-8 BOM', () => {
      const csv = generateSigadCsv(sampleDeclarationData);
      expect(csv.startsWith('\uFEFF')).toBe(true);
      expect(csv).toContain('ALCES_SIGAD_D10_DECLARATION');
      expect(csv).toContain('DOSSIER_REF;DK-2026-001');
      expect(csv).toContain('BUREAU_CODE;1600');
      expect(csv).toContain('IMPORTATEUR_NIF;002416098765432');
      expect(csv).toContain('CONNAISSEMENT_BL;MEDU987654321');
      expect(csv).toContain('MSCU9876543;40_HC;SL-DZ-4401;26500');
      expect(csv).toContain('8481.80.00');
    });
  });

  describe('formatD10TechnicalSheet', () => {
    it('formats summary in French', () => {
      const frSheet = formatD10TechnicalSheet(sampleDeclarationData, 'fr');
      expect(frSheet).toContain('FICHE TECHNIQUE DÉCLARATION D10 — ALCES / SIGAD');
      expect(frSheet).toContain('DK-2026-001');
      expect(frSheet).toContain('002416098765432');
      expect(frSheet).toContain('MEDU987654321');
      expect(frSheet).toContain('MSCU9876543');
    });

    it('formats summary in Arabic', () => {
      const arSheet = formatD10TechnicalSheet(sampleDeclarationData, 'ar');
      expect(arSheet).toContain('بطاقة البيانات الجمركية - تصريح مفصل (D10)');
      expect(arSheet).toContain('DK-2026-001');
      expect(arSheet).toContain('002416098765432');
      expect(arSheet).toContain('MEDU987654321');
    });
  });
});
