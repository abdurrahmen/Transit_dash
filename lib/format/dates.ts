/**
 * Date Formatting Utilities
 * 
 * Formats dates using Algerian timezone and locale conventions:
 * - Always uses Africa/Algiers timezone explicitly
 * - Short format: dd/MM/yyyy (fr-DZ for both languages)
 * - Long format: Uses fr-DZ for French, ar-DZ for Arabic month names
 */

function parseDateInput(date: Date | string): Date {
  if (date instanceof Date) {
    return date;
  }
  if (typeof date === 'string') {
    // If date is pure YYYY-MM-DD, anchor at noon UTC to avoid day shift in Africa/Algiers (UTC+1)
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return new Date(`${date}T12:00:00Z`);
    }
    return new Date(date);
  }
  return new Date(NaN);
}

/**
 * Formats a date in short (dd/MM/yyyy) or long format.
 * Supports both (date, format, locale) and (date, locale, format) argument orders.
 */
export function formatDate(
  date: Date | string,
  arg2: 'short' | 'long' | 'fr' | 'ar' = 'short',
  arg3: 'short' | 'long' | 'fr' | 'ar' = 'fr'
): string {
  const parsed = parseDateInput(date);

  if (isNaN(parsed.getTime())) {
    return '—';
  }

  const format: 'short' | 'long' =
    arg2 === 'short' || arg2 === 'long'
      ? arg2
      : arg3 === 'short' || arg3 === 'long'
      ? arg3
      : 'short';

  const locale: 'fr' | 'ar' =
    arg2 === 'fr' || arg2 === 'ar'
      ? arg2
      : arg3 === 'fr' || arg3 === 'ar'
      ? arg3
      : 'fr';

  // Short format: dd/MM/yyyy using fr-DZ for both French and Arabic
  if (format === 'short') {
    return new Intl.DateTimeFormat('fr-DZ', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'Africa/Algiers',
    }).format(parsed);
  }

  // Long format: use ar-DZ for Arabic month names, fr-DZ for French
  const displayLocale = locale === 'ar' ? 'ar-DZ' : 'fr-DZ';
  return new Intl.DateTimeFormat(displayLocale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Algiers',
  }).format(parsed);
}

export function formatDateDz(date: Date | string, locale: 'fr' | 'ar' = 'fr'): string {
  return formatDate(date, 'short', locale);
}

/**
 * Formats a time in 24-hour format (HH:mm).
 */
export function formatTime(date: Date | string, _locale?: 'fr' | 'ar'): string {
  void _locale;
  const parsed = parseDateInput(date);

  if (isNaN(parsed.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat('fr-DZ', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Africa/Algiers',
  }).format(parsed);
}

/**
 * Formats a datetime in short format with time.
 */
export function formatDateTime(
  date: Date | string,
  locale: 'fr' | 'ar' = 'fr'
): string {
  const dateStr = formatDate(date, 'short', locale);
  const timeStr = formatTime(date, locale);

  if (dateStr === '—' || timeStr === '—') {
    return '—';
  }

  return `${dateStr} ${timeStr}`;
}

/**
 * Formats a relative time (e.g., "il y a 2 jours" or "dans 3 jours").
 */
export function formatRelativeTime(
  date: Date | string,
  locale: 'fr' | 'ar' = 'fr'
): string {
  const parsed = parseDateInput(date);

  if (isNaN(parsed.getTime())) {
    return '—';
  }

  const now = new Date();
  const diffMs = now.getTime() - parsed.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  const displayLocale = locale === 'ar' ? 'ar-DZ' : 'fr-DZ';
  const rtf = new Intl.RelativeTimeFormat(displayLocale, { numeric: 'auto' });

  if (Math.abs(diffDays) < 1) {
    return rtf.format(0, 'day');
  } else if (Math.abs(diffDays) < 7) {
    return rtf.format(-diffDays, 'day');
  } else if (Math.abs(diffDays) < 30) {
    const weeks = Math.round(diffDays / 7);
    return rtf.format(-weeks, 'week');
  } else if (Math.abs(diffDays) < 365) {
    const months = Math.round(diffDays / 30);
    return rtf.format(-months, 'month');
  } else {
    const years = Math.round(diffDays / 365);
    return rtf.format(-years, 'year');
  }
}

/**
 * Returns today's calendar date in Africa/Algiers as YYYY-MM-DD.
 * Mirrors private.today_dz() in SQL.
 */
export function todayDz(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Africa/Algiers',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/**
 * Adds days to a YYYY-MM-DD calendar date and returns YYYY-MM-DD.
 */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Whole days from `from` to `to` (both YYYY-MM-DD). Negative when `to` is earlier.
 */
export function daysBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T12:00:00Z`);
  const b = Date.parse(`${to}T12:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}
