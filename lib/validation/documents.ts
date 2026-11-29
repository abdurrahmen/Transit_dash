import { z } from 'zod';

export const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

export const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
] as const;

export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

export const ALLOWED_FILE_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png', '.docx', '.xlsx'] as const;

/**
 * Sanitizes a filename to keep only ASCII letters, digits, dots, dashes and underscores,
 * replaces everything else with `_`, and guarantees max 100 characters including extension.
 */
export function sanitizeFileName(originalName: string): string {
  const trimmed = originalName.trim();
  const lastDot = trimmed.lastIndexOf('.');
  let base = lastDot > 0 ? trimmed.slice(0, lastDot) : trimmed;
  const ext = lastDot > 0 ? trimmed.slice(lastDot).toLowerCase() : '';

  // Replace invalid characters with underscore
  base = base.replace(/[^a-zA-Z0-9._-]/g, '_');
  const safeExt = ext.replace(/[^a-zA-Z0-9.]/g, '');

  const maxBaseLen = Math.max(1, 100 - safeExt.length);
  const truncatedBase = base.slice(0, maxBaseLen);

  const result = `${truncatedBase}${safeExt}`;
  return result.slice(0, 100);
}

/**
 * Checks whether a given MIME type or file name extension is allowed.
 */
export function isAllowedFileType(file: File): boolean {
  if (ALLOWED_MIME_TYPES.includes(file.type as AllowedMimeType)) {
    return true;
  }
  const name = file.name.toLowerCase();
  return ALLOWED_FILE_EXTENSIONS.some((ext) => name.endsWith(ext));
}

export const rejectDocumentSchema = z.object({
  versionId: z.string().uuid(),
  reason: z.string().trim().min(5, { message: 'reason_min_length' }),
});

export type RejectDocumentInput = z.infer<typeof rejectDocumentSchema>;

export const uploadDocumentSchema = z.object({
  clientId: z.string().uuid(),
  fileId: z.string().uuid().nullable().optional(),
  documentTypeId: z.string().uuid(),
  title: z.string().trim().max(200).optional().nullable(),
  storagePath: z.string().min(5),
  originalName: z.string().min(1).max(255),
  mimeType: z.string().min(1),
  sizeBytes: z.number().int().positive().max(MAX_FILE_SIZE_BYTES),
  documentId: z.string().uuid().nullable().optional(),
});

export type UploadDocumentInput = z.infer<typeof uploadDocumentSchema>;
