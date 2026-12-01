import { describe, it, expect } from 'vitest';
import { sanitizeCsvCell, formatCsvRow, buildCsv, buildFilesCsv } from '../lib/format/csv';

describe('CSV Formatting Utilities', () => {
  describe('sanitizeCsvCell', () => {
    it('returns empty string for null or undefined', () => {
      expect(sanitizeCsvCell(null)).toBe('');
      expect(sanitizeCsvCell(undefined)).toBe('');
    });

    it('formats numbers with comma decimal', () => {
      expect(sanitizeCsvCell(1234.56)).toBe('1234,56');
      expect(sanitizeCsvCell(0.5)).toBe('0,5');
      expect(sanitizeCsvCell(100)).toBe('100');
    });

    it('guards against formula injection with =, +, -, @, tab, and carriage return', () => {
      expect(sanitizeCsvCell('=1+1')).toBe('"\'=1+1"');
      expect(sanitizeCsvCell('+cmd|')).toBe('"\'+cmd|"');
      expect(sanitizeCsvCell('-calc')).toBe('"\'-calc"');
      expect(sanitizeCsvCell('@SUM(A1:A5)')).toBe('"\'@SUM(A1:A5)"');
      expect(sanitizeCsvCell('\t=1+1')).toBe('"\'\t=1+1"');
      expect(sanitizeCsvCell('\tplain')).toBe('"\'\tplain"');
      expect(sanitizeCsvCell('\r=1+1')).toBe('"\'\r=1+1"');
      expect(sanitizeCsvCell('\rplain')).toBe('"\'\rplain"');
    });

    it('escapes cells containing semicolons', () => {
      expect(sanitizeCsvCell('Algiers;Oran')).toBe('"Algiers;Oran"');
    });

    it('escapes cells containing double quotes', () => {
      expect(sanitizeCsvCell('Container "A"')).toBe('"Container ""A"""');
    });

    it('escapes cells containing line breaks', () => {
      expect(sanitizeCsvCell('Line 1\r\nLine 2')).toBe('"Line 1\r\nLine 2"');
      expect(sanitizeCsvCell('Line 1\nLine 2')).toBe('"Line 1\nLine 2"');
    });

    it('formats Date objects as dd/MM/yyyy', () => {
      const d = new Date('2026-11-21T12:00:00Z');
      expect(sanitizeCsvCell(d)).toBe('21/11/2026');
    });
  });

  describe('formatCsvRow', () => {
    it('joins values with semicolons', () => {
      const row = formatCsvRow(['ABC', 'XYZ', 42]);
      expect(row).toBe('ABC;XYZ;42');
    });

    it('correctly protects and quotes values across multiple columns', () => {
      const row = formatCsvRow(['=SUM', 'Normal;Value', 'Plain']);
      expect(row).toBe('"\'=SUM";"Normal;Value";Plain');
    });
  });

  describe('buildCsv', () => {
    it('prepends UTF-8 BOM, separates with semicolons, and ends lines with CRLF', () => {
      const headers = ['Col1', 'Col2'];
      const data = [
        ['val1', 'val2'],
        ['val3', 'val4'],
      ];
      const csv = buildCsv(headers, data);

      // Verify BOM
      expect(csv.startsWith('\uFEFF')).toBe(true);

      // Verify CRLF
      expect(csv).toContain('\r\n');
      expect(csv.endsWith('\r\n')).toBe(true);

      // Verify lines
      const lines = csv.replace('\uFEFF', '').split('\r\n').filter(Boolean);
      expect(lines).toHaveLength(3);
      expect(lines[0]).toBe('Col1;Col2');
      expect(lines[1]).toBe('val1;val2');
      expect(lines[2]).toBe('val3;val4');
    });
  });

  describe('buildFilesCsv', () => {
    it('builds a full files export CSV matching required columns', () => {
      const headers = [
        'Numéro',
        'Client',
        'Marchandise',
        'Famille',
        'Étape',
        'Statut',
        'Assigné à',
        'Connaissement',
        'Date arrivée',
        'N° BAD',
        'Date BAD',
        'Statut déclaration',
        'N° Déclaration',
        'Circuit',
        'Prochaine échéance',
        'Documents manquants',
        'Créé le',
        'Mis à jour le',
      ];

      const records = [
        {
          number: 'DZ-2026-0001',
          client: 'SARL Import Plus',
          goods_description: 'Pièces détachées',
          product_family: 'Général',
          stage: 'Déclaration',
          status: 'Ouvert',
          assigned_to: 'Karim Hadj',
          bill_of_lading: 'BL-998877',
          arrived_on: '2026-11-15',
          delivery_order_no: 'BAD-1234',
          delivery_order_received_on: '2026-11-18',
          declaration_status: 'Prêt à déposer',
          declaration_no: null,
          channel: null,
          next_deadline: 'Déclaration due le 06/12/2026',
          missing_documents: 0,
          created_at: '2026-11-10T10:00:00Z',
          updated_at: '2026-11-20T14:30:00Z',
        },
      ];

      const csv = buildFilesCsv(headers, records);

      expect(csv.startsWith('\uFEFF')).toBe(true);
      expect(csv).toContain('DZ-2026-0001;SARL Import Plus;Pièces détachées;Général;Déclaration;Ouvert;Karim Hadj;BL-998877;15/11/2026;BAD-1234;18/11/2026;Prêt à déposer;—;—;Déclaration due le 06/12/2026;0;10/11/2026;20/11/2026');
    });
  });
});
