/**
 * File Size Formatting Utilities
 * 
 * Formats byte values into human-readable sizes:
 * - Uses fr-DZ locale for numeric formatting
 * - Format: 1,00 Mo (French) or 1,00 مب (Arabic)
 * - Units: o/بايت (bytes), Ko/كب (KB), Mo/مب (MB), Go/جب (GB)
 */

/**
 * Formats a file size in bytes to a human-readable string.
 * 
 * @param bytes - The file size in bytes
 * @param locale - The display locale ('fr' or 'ar')
 * @returns Formatted file size string
 * 
 * @example
 * formatFileSize(500, 'fr') // "500 o"
 * formatFileSize(1024, 'fr') // "1,00 Ko"
 * formatFileSize(1048576, 'fr') // "1,00 Mo"
 * formatFileSize(1073741824, 'fr') // "1,00 Go"
 * formatFileSize(1024, 'ar') // "1,00 كب"
 */
export function formatFileSize(bytes: number, locale: 'fr' | 'ar'): string {
  // Validate input
  if (typeof bytes !== 'number' || isNaN(bytes) || bytes < 0) {
    return locale === 'ar' ? '0 بايت' : '0 o';
  }

  // Handle zero bytes
  if (bytes === 0) {
    return locale === 'ar' ? '0 بايت' : '0 o';
  }

  // Define size thresholds and units
  const units =
    locale === 'ar'
      ? ['بايت', 'كب', 'مب', 'جب', 'تب']
      : ['o', 'Ko', 'Mo', 'Go', 'To'];

  // Calculate size tier
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const value = bytes / Math.pow(k, i);

  // Format number using fr-DZ locale
  const formatted = new Intl.NumberFormat('fr-DZ', {
    minimumFractionDigits: i === 0 ? 0 : 2,
    maximumFractionDigits: i === 0 ? 0 : 2,
  }).format(value);

  return `${formatted} ${units[i]}`;
}

/**
 * Parses a human-readable file size string to bytes.
 * 
 * @param sizeStr - File size string (e.g., "1.5 Mo", "500 Ko")
 * @returns Size in bytes or null if invalid
 * 
 * @example
 * parseFileSize('1.5 Mo') // 1572864
 * parseFileSize('500 Ko') // 512000
 * parseFileSize('invalid') // null
 */
export function parseFileSize(sizeStr: string): number | null {
  if (!sizeStr || typeof sizeStr !== 'string') {
    return null;
  }

  // Extract number and unit
  const match = sizeStr.match(/^([\d,.\s]+)\s*([a-zA-Z]+|[^\x00-\x7F]+)$/);
  if (!match) {
    return null;
  }

  const numberStr = match[1].replace(/\s/g, '').replace(',', '.');
  const value = parseFloat(numberStr);
  const unit = match[2].toLowerCase();

  if (isNaN(value)) {
    return null;
  }

  // Map units to multipliers
  const multipliers: Record<string, number> = {
    o: 1,
    ko: 1024,
    mo: 1024 * 1024,
    go: 1024 * 1024 * 1024,
    to: 1024 * 1024 * 1024 * 1024,
    // Arabic units
    بايت: 1,
    كب: 1024,
    مب: 1024 * 1024,
    جب: 1024 * 1024 * 1024,
    تب: 1024 * 1024 * 1024 * 1024,
  };

  const multiplier = multipliers[unit];
  if (multiplier === undefined) {
    return null;
  }

  return Math.round(value * multiplier);
}
