/**
 * ISO 6346 container identification code check.
 * Standard format: 4 letters (owner prefix + category) followed by 7 digits (serial number + check digit).
 * Note: A non-standard number produces a soft warning without blocking saving.
 */
export function isStandardContainerNumber(containerNo: string): boolean {
  if (!containerNo) return false;
  return /^[A-Za-z]{4}\d{7}$/.test(containerNo.trim());
}

export const COMMON_CONTAINER_TYPES = [
  { value: '20_DV', label: '20′ Dry Van (20 DV)' },
  { value: '40_DV', label: '40′ Dry Van (40 DV)' },
  { value: '40_HC', label: '40′ High Cube (40 HC)' },
  { value: '20_OT', label: '20′ Open Top (20 OT)' },
  { value: '40_OT', label: '40′ Open Top (40 OT)' },
  { value: '20_RF', label: '20′ Reefer (20 RF)' },
  { value: '40_RF', label: '40′ Reefer (40 RF)' },
  { value: '20_FR', label: '20′ Flat Rack (20 FR)' },
  { value: '40_FR', label: '40′ Flat Rack (40 FR)' },
  { value: 'other', label: 'Autre' },
] as const;

export interface ContainerTrackingMetadata {
  freeTimeDays?: number; // e.g. 15 or 21 days granted by shipping line
  returnedAt?: string | null; // ISO YYYY-MM-DD empty container returned
  dailyRate?: number | null; // e.g. 35 (USD/EUR)
  currency?: string; // 'USD' | 'EUR' | 'DZD'
  textNotes?: string;
}

/**
 * Parses container notes which may either be plain text or a structured metadata string.
 */
export function parseContainerNotes(rawNotes: string | null | undefined): ContainerTrackingMetadata {
  if (!rawNotes) {
    return { freeTimeDays: 15, returnedAt: null, dailyRate: null, currency: 'USD', textNotes: '' };
  }

  const trimmed = rawNotes.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed);
      return {
        freeTimeDays: typeof parsed.freeTimeDays === 'number' ? parsed.freeTimeDays : 15,
        returnedAt: typeof parsed.returnedAt === 'string' ? parsed.returnedAt : null,
        dailyRate: typeof parsed.dailyRate === 'number' ? parsed.dailyRate : null,
        currency: typeof parsed.currency === 'string' ? parsed.currency : 'USD',
        textNotes: typeof parsed.textNotes === 'string' ? parsed.textNotes : '',
      };
    } catch {
      // Fallback to plain text if JSON parse fails
    }
  }

  return {
    freeTimeDays: 15,
    returnedAt: null,
    dailyRate: null,
    currency: 'USD',
    textNotes: rawNotes,
  };
}

/**
 * Serializes container tracking metadata into the notes field safely.
 */
export function serializeContainerNotes(meta: ContainerTrackingMetadata): string {
  const hasTrackingData =
    Boolean(meta.returnedAt) ||
    (typeof meta.dailyRate === 'number' && meta.dailyRate > 0) ||
    (typeof meta.freeTimeDays === 'number' && meta.freeTimeDays !== 15);

  if (!hasTrackingData) {
    return meta.textNotes?.trim() || '';
  }

  return JSON.stringify({
    freeTimeDays: meta.freeTimeDays ?? 15,
    returnedAt: meta.returnedAt || null,
    dailyRate: meta.dailyRate || null,
    currency: meta.currency || 'USD',
    textNotes: meta.textNotes?.trim() || '',
  });
}
