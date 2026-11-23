/**
 * The nine linear clearance stages of a sea import file.
 */
export const STAGES = [
  'pre_domiciliation',
  'shipment',
  'arrival',
  'delivery_order',
  'declaration',
  'inspection',
  'duties',
  'release',
  'delivery_invoicing',
] as const;

export type StageKey = (typeof STAGES)[number];
