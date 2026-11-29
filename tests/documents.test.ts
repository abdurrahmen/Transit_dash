import { describe, it, expect } from 'vitest';
import {
  sanitizeFileName,
  rejectDocumentSchema,
  uploadDocumentSchema,
  MAX_FILE_SIZE_BYTES,
} from '@/lib/validation/documents';

describe('sanitizeFileName', () => {
  it('replaces spaces and special characters with underscore', () => {
    expect(sanitizeFileName('facture d’achat n° 123.pdf')).toBe('facture_d_achat_n__123.pdf');
    expect(sanitizeFileName('bon de livraison (copie).jpg')).toBe('bon_de_livraison__copie_.jpg');
    expect(sanitizeFileName('déclaration@douane#1.png')).toBe('d_claration_douane_1.png');
  });

  it('keeps dots, dashes, and underscores', () => {
    expect(sanitizeFileName('BL-2026_09.v1.pdf')).toBe('BL-2026_09.v1.pdf');
  });

  it('truncates to at most 100 characters including extension', () => {
    const longName = 'a'.repeat(120) + '.pdf';
    const sanitized = sanitizeFileName(longName);
    expect(sanitized.length).toBeLessThanOrEqual(100);
    expect(sanitized.endsWith('.pdf')).toBe(true);
  });
});

describe('rejectDocumentSchema', () => {
  it('rejects reasons with fewer than 5 characters after trimming', () => {
    const res1 = rejectDocumentSchema.safeParse({
      versionId: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
      reason: 'bad',
    });
    expect(res1.success).toBe(false);

    const res2 = rejectDocumentSchema.safeParse({
      versionId: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
      reason: '   no   ',
    });
    expect(res2.success).toBe(false);
  });

  it('accepts reasons with 5 or more characters', () => {
    const res = rejectDocumentSchema.safeParse({
      versionId: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
      reason: 'Signature illisible ou manquante',
    });
    expect(res.success).toBe(true);
  });
});

describe('uploadDocumentSchema', () => {
  const validPayload = {
    clientId: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
    fileId: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6e',
    documentTypeId: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6f',
    title: 'Facture commerciale',
    storagePath: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6c/uuid/facture.pdf',
    originalName: 'facture.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 1024 * 500, // 500 KB
  };

  it('validates a correct payload', () => {
    const res = uploadDocumentSchema.safeParse(validPayload);
    expect(res.success).toBe(true);
  });

  it('rejects files larger than 20 MB', () => {
    const res = uploadDocumentSchema.safeParse({
      ...validPayload,
      sizeBytes: MAX_FILE_SIZE_BYTES + 1,
    });
    expect(res.success).toBe(false);
  });
});
