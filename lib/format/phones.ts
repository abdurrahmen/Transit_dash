/**
 * Phone Number Formatting Utilities
 * 
 * Formats Algerian phone numbers using national display format:
 * - Stored as E.164 format (+213...)
 * - Displayed as national format (0550 12 34 56)
 */

import { parsePhoneNumber, isValidPhoneNumber } from 'libphonenumber-js';

/**
 * Formats an Algerian phone number from E.164 to national display format.
 * 
 * @param e164 - Phone number in E.164 format (+213550123456) or national format
 * @returns Formatted phone number string (0550 12 34 56)
 * 
 * @example
 * formatPhone('+213550123456') // "0550 12 34 56"
 * formatPhone('+21321123456') // "021 12 34 56"
 * formatPhone('0550123456') // "0550 12 34 56"
 * formatPhone('invalid') // "invalid"
 */
export function formatPhone(e164: string): string {
  // Return original string if empty or invalid type
  if (!e164 || typeof e164 !== 'string') {
    return e164 || '';
  }

  try {
    // Check if it's a valid phone number
    if (!isValidPhoneNumber(e164, 'DZ')) {
      // Try parsing without country check
      const phoneNumber = parsePhoneNumber(e164, 'DZ');
      if (phoneNumber) {
        return phoneNumber.formatNational();
      }
      // Return original if can't be parsed
      return e164;
    }

    // Parse and format to national
    const phoneNumber = parsePhoneNumber(e164, 'DZ');
    return phoneNumber.formatNational();
  } catch {
    // Return original string if parsing fails
    return e164;
  }
}

/**
 * Validates an Algerian phone number.
 * 
 * @param phone - Phone number to validate
 * @returns True if valid Algerian phone number
 * 
 * @example
 * isValidAlgerianPhone('+213550123456') // true
 * isValidAlgerianPhone('0550123456') // true
 * isValidAlgerianPhone('invalid') // false
 */
export function isValidAlgerianPhone(phone: string): boolean {
  if (!phone || typeof phone !== 'string') {
    return false;
  }

  try {
    return isValidPhoneNumber(phone, 'DZ');
  } catch {
    return false;
  }
}

/**
 * Converts a national format phone number to E.164 format for storage.
 * 
 * @param national - Phone number in national format (0550 12 34 56)
 * @returns Phone number in E.164 format (+213550123456) or original if invalid
 * 
 * @example
 * toE164('0550 12 34 56') // "+213550123456"
 * toE164('0550123456') // "+213550123456"
 */
export function toE164(national: string): string {
  if (!national || typeof national !== 'string') {
    return national || '';
  }

  try {
    const phoneNumber = parsePhoneNumber(national, 'DZ');
    if (phoneNumber && phoneNumber.isValid()) {
      return phoneNumber.number;
    }
    return national;
  } catch {
    return national;
  }
}
