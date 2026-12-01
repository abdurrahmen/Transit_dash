import { formatDate } from './dates';

/**
 * CSV Formatting Utilities for Excel
 * - UTF-8 Byte-Order Mark (\uFEFF)
 * - Semicolon (;) separator
 * - CRLF (\r\n) line endings
 * - Formula injection guard (=, +, -, @, tab, CR) prefixed with '
 * - Dates as dd/MM/yyyy
 * - Decimal numbers with comma and no thousands separator
 */

/**
 * Escapes a single cell value for CSV with Excel formula injection protection.
 */
export function sanitizeCsvCell(val: unknown): string {
  if (val === null || val === undefined) {
    return '';
  }

  // Handle numbers with comma decimal
  if (typeof val === 'number') {
    return String(val).replace('.', ',');
  }

  // Handle Date objects
  if (val instanceof Date) {
    return formatDate(val, 'short');
  }

  let str = String(val);

  // Formula injection guard: if string starts with =, +, -, @, tab, or CR, prepend with '
  const firstChar = str[0];
  if (
    firstChar === '=' ||
    firstChar === '+' ||
    firstChar === '-' ||
    firstChar === '@' ||
    firstChar === '\t' ||
    firstChar === '\r'
  ) {
    str = `'${str}`;
  }

  // Escape double quotes and wrap in quotes if contains delimiter, quote, or newline
  if (
    str.includes(';') ||
    str.includes('"') ||
    str.includes('\n') ||
    str.includes('\r') ||
    str.startsWith("'")
  ) {
    str = `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

/**
 * Formats a single CSV row joined with semicolons.
 */
export function formatCsvRow(cells: unknown[]): string {
  return cells.map(sanitizeCsvCell).join(';');
}

/**
 * Builds a complete CSV file string with UTF-8 BOM, semicolon delimiters, and CRLF endings.
 */
export function buildCsv(headers: string[], rows: unknown[][]): string {
  const headerLine = formatCsvRow(headers);
  const dataLines = rows.map(formatCsvRow);
  const body = [headerLine, ...dataLines].join('\r\n');
  return `\uFEFF${body}\r\n`;
}

export interface FileExportRow {
  number: string;
  client: string;
  goods_description: string;
  product_family: string;
  stage: string;
  status: string;
  assigned_to: string;
  bill_of_lading: string;
  arrived_on: string | null;
  delivery_order_no: string | null;
  delivery_order_received_on: string | null;
  declaration_status: string;
  declaration_no: string | null;
  channel: string | null;
  next_deadline: string | null;
  missing_documents: number | string;
  created_at: string;
  updated_at: string;
}

/**
 * Builds the files export CSV from typed file export rows.
 */
export function buildFilesCsv(headers: string[], records: FileExportRow[]): string {
  const rows = records.map((f) => [
    f.number,
    f.client,
    f.goods_description,
    f.product_family,
    f.stage,
    f.status,
    f.assigned_to,
    f.bill_of_lading,
    f.arrived_on ? formatDate(f.arrived_on, 'short') : '—',
    f.delivery_order_no || '—',
    f.delivery_order_received_on ? formatDate(f.delivery_order_received_on, 'short') : '—',
    f.declaration_status,
    f.declaration_no || '—',
    f.channel || '—',
    f.next_deadline || '—',
    f.missing_documents,
    formatDate(f.created_at, 'short'),
    formatDate(f.updated_at, 'short'),
  ]);

  return buildCsv(headers, rows);
}
