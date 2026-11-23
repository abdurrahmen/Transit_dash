/**
 * Money Formatting Utilities
 * 
 * Formats currency amounts using Algerian locale conventions:
 * - Uses fr-DZ locale for numeric formatting in both French and Arabic
 * - Format: 1 234 567,89 DA (French) or 1 234 567,89 د.ج (Arabic)
 * - Narrow no-break space for thousands, comma for decimals
 * - Two decimal places for all amounts
 */

/**
 * Formats an amount in Algerian Dinar (DZD) with proper locale formatting.
 * 
 * @param amount - The numeric amount to format
 * @param locale - The display locale ('fr' or 'ar')
 * @returns Formatted money string with currency symbol
 * 
 * @example
 * formatMoney(1250000.00, 'fr') // "1 250 000,00 DA"
 * formatMoney(1250000.00, 'ar') // "1 250 000,00 د.ج"
 * formatMoney(0, 'fr') // "0,00 DA"
 * formatMoney(-1234.56, 'fr') // "-1 234,56 DA"
 */
export function formatMoney(amount: number, locale: 'fr' | 'ar'): string {
  // Validate input - return safe fallback for invalid inputs
  if (typeof amount !== 'number' || isNaN(amount)) {
    return locale === 'ar' ? '0,00 د.ج' : '0,00 DA';
  }

  // Use fr-DZ locale for numeric formatting in both languages
  const formatted = new Intl.NumberFormat('fr-DZ', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  // Append currency symbol based on locale
  return locale === 'ar' ? `${formatted} د.ج` : `${formatted} DA`;
}

/**
 * Formats an amount in a specified currency (non-DZD).
 * 
 * @param amount - The numeric amount to format
 * @param currencyCode - ISO currency code (e.g., 'USD', 'EUR')
 * @param locale - The display locale ('fr' or 'ar')
 * @returns Formatted money string with ISO currency code
 * 
 * @example
 * formatCurrency(12400.00, 'USD', 'fr') // "12 400,00 USD"
 * formatCurrency(5000.00, 'EUR', 'ar') // "5 000,00 EUR"
 */
export function formatCurrency(
  amount: number,
  currencyCode: string,
  _locale?: 'fr' | 'ar'
): string {
  void _locale;
  // Validate input
  if (typeof amount !== 'number' || isNaN(amount)) {
    return `0,00 ${currencyCode}`;
  }

  // Use fr-DZ locale for numeric formatting
  const formatted = new Intl.NumberFormat('fr-DZ', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  return `${formatted} ${currencyCode}`;
}
