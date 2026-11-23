/**
 * Number Formatting Utilities
 * 
 * Formats numbers using Algerian locale conventions:
 * - Uses fr-DZ locale in both French and Arabic
 * - Format: 1 234 567,89
 * - Narrow no-break space for thousands, comma for decimals
 */

/**
 * Formats a number with proper thousand separators and decimal notation.
 * 
 * @param value - The numeric value to format
 * @param locale - The display locale ('fr' or 'ar') - uses fr-DZ for both
 * @param decimals - Optional number of decimal places (default: auto)
 * @returns Formatted number string
 * 
 * @example
 * formatNumber(1234567, 'fr') // "1 234 567"
 * formatNumber(1234.56, 'fr') // "1 234,56"
 * formatNumber(1234567.891, 'fr', 2) // "1 234 567,89"
 * formatNumber(-1234, 'ar') // "-1 234"
 */
export function formatNumber(
  value: number,
  locale: 'fr' | 'ar',
  decimals?: number
): string {
  void locale;
  // Validate input
  if (typeof value !== 'number' || isNaN(value)) {
    return '0';
  }

  // Use fr-DZ locale for numeric formatting in both languages
  const options: Intl.NumberFormatOptions =
    decimals !== undefined
      ? {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        }
      : {};

  return new Intl.NumberFormat('fr-DZ', options).format(value);
}

/**
 * Formats a number as a percentage.
 * 
 * @param value - The numeric value to format (0.5 = 50%)
 * @param locale - The display locale ('fr' or 'ar')
 * @param decimals - Number of decimal places (default: 0)
 * @returns Formatted percentage string
 * 
 * @example
 * formatPercentage(0.5, 'fr') // "50 %"
 * formatPercentage(0.8542, 'fr', 2) // "85,42 %"
 */
export function formatPercentage(
  value: number,
  locale: 'fr' | 'ar',
  decimals: number = 0
): string {
  void locale;
  // Validate input
  if (typeof value !== 'number' || isNaN(value)) {
    return '0 %';
  }

  const formatted = new Intl.NumberFormat('fr-DZ', {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);

  return formatted;
}
