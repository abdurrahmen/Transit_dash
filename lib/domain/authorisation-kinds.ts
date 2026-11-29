/**
 * Authorisation Kind Suggestions
 * Standard ministry authorisations and certificates required for Algerian customs clearance.
 * Section 10.7
 */

export interface AuthorisationKindOption {
  key: string;
  labelFr: string;
  labelAr: string;
}

export const AUTHORISATION_KINDS: AuthorisationKindOption[] = [
  {
    key: 'import_licence',
    labelFr: 'Licence d’importation',
    labelAr: 'رخصة استيراد',
  },
  {
    key: 'conformity_certificate',
    labelFr: 'Certificat de conformité et de qualité',
    labelAr: 'شهادة المطابقة والجودة',
  },
  {
    key: 'phytosanitary_certificate',
    labelFr: 'Certificat phytosanitaire',
    labelAr: 'شهادة الصحة النباتية',
  },
  {
    key: 'veterinary_certificate',
    labelFr: 'Certificat vétérinaire',
    labelAr: 'شهادة بيطرية',
  },
  {
    key: 'health_authorisation',
    labelFr: 'Autorisation sanitaire',
    labelAr: 'رخصة صحية',
  },
  {
    key: 'other',
    labelFr: 'Autre document ou certificat',
    labelAr: 'وثيقة أو شهادة أخرى',
  },
];

/**
 * Returns the localized label for a known kind key, or the raw string if custom.
 */
export function getAuthorisationKindLabel(kind: string, locale: 'fr' | 'ar'): string {
  const match = AUTHORISATION_KINDS.find((k) => k.key === kind);
  if (!match) {
    return kind;
  }
  return locale === 'ar' ? match.labelAr : match.labelFr;
}
