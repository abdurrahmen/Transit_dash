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
