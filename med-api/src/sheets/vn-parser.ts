const FORMULA_ERRORS = new Set([
  '#N/A',
  '#VALUE!',
  '#REF!',
  '#DIV/0!',
  '#NAME?',
  '#NUM!',
  '#NULL!',
  '#ERROR!',
]);

const VN_THOUSAND_INT_PATTERN = /^-?[1-9]\d{0,2}(\.\d{3})+$/;
const VN_COMMA_DECIMAL_PATTERN = /^-?(?:0|[1-9]\d{0,2}(?:\.\d{3})+|\d+),\d+$/;
const STANDARD_DECIMAL_PATTERN = /^-?\d+(\.\d+)?$/;
const VN_DATE_PATTERN = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface ParsedVnDate {
  isoDate: string;
  year: number;
}

function toFiniteNumber(normalized: string): number | null {
  if (!STANDARD_DECIMAL_PATTERN.test(normalized)) {
    return null;
  }
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function trimText(raw: unknown): string {
  if (typeof raw === 'string') {
    return raw.trim();
  }
  if (typeof raw === 'number' || typeof raw === 'boolean') {
    return String(raw).trim();
  }
  return '';
}

export function normalizeCodeKey(raw: unknown): string {
  return trimText(raw).toUpperCase();
}

export function normalizeTaxId(raw: unknown): string {
  const trimmed = trimText(raw);
  if (!trimmed) {
    return '';
  }
  return /^\d+$/.test(trimmed) && trimmed.length < 10
    ? trimmed.padStart(10, '0')
    : trimmed;
}

export function isSheetFormulaError(raw: unknown): boolean {
  return FORMULA_ERRORS.has(trimText(raw).toUpperCase());
}

export function parseVnNumber(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }

  const trimmed = trimText(raw);
  if (!trimmed || isSheetFormulaError(trimmed)) {
    return null;
  }

  if (trimmed.includes(',')) {
    if (!VN_COMMA_DECIMAL_PATTERN.test(trimmed)) {
      return null;
    }
    return toFiniteNumber(trimmed.replace(/\./g, '').replace(',', '.'));
  }

  if (VN_THOUSAND_INT_PATTERN.test(trimmed)) {
    return toFiniteNumber(trimmed.replace(/\./g, ''));
  }

  return toFiniteNumber(trimmed);
}

export function parseVnPercent(raw: unknown): number | null {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) {
      return null;
    }
    return raw > 0 && raw < 1 ? Math.round(raw * 10000) / 100 : raw;
  }

  const trimmed = trimText(raw);
  if (!trimmed || isSheetFormulaError(trimmed)) {
    return null;
  }

  if (trimmed.endsWith('%')) {
    return parseVnNumber(trimmed.slice(0, -1));
  }

  const parsed = parseVnNumber(trimmed);
  if (parsed === null) {
    return null;
  }

  if (/^0[.,]\d+$/.test(trimmed) && parsed > 0 && parsed < 1) {
    return Math.round(parsed * 10000) / 100;
  }

  return parsed;
}

function toValidCalendarDate(
  year: number,
  month: number,
  day: number,
): ParsedVnDate | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const candidate = new Date(Date.UTC(year, month - 1, day));
  if (
    candidate.getUTCFullYear() !== year ||
    candidate.getUTCMonth() !== month - 1 ||
    candidate.getUTCDate() !== day
  ) {
    return null;
  }

  return {
    isoDate: `${year.toString().padStart(4, '0')}-${month
      .toString()
      .padStart(2, '0')}-${day.toString().padStart(2, '0')}`,
    year,
  };
}

export function resolveHeaderIndex(
  headers: string[],
  target: string,
  fallbackIndex: number,
  occurrence = 0,
): number {
  const normalizedTarget = trimText(target).toLowerCase();
  let seen = 0;
  for (let i = 0; i < headers.length; i += 1) {
    if (trimText(headers[i]).toLowerCase() === normalizedTarget) {
      if (seen === occurrence) {
        return i;
      }
      seen += 1;
    }
  }
  return fallbackIndex;
}

export function parseVnDate(raw: unknown): ParsedVnDate | null {
  const trimmed = trimText(raw);
  if (!trimmed || isSheetFormulaError(trimmed)) {
    return null;
  }

  const match = VN_DATE_PATTERN.exec(trimmed);
  if (!match) {
    return null;
  }

  return toValidCalendarDate(
    Number.parseInt(match[3], 10),
    Number.parseInt(match[2], 10),
    Number.parseInt(match[1], 10),
  );
}

export function parseIsoOrVnDate(raw: unknown): ParsedVnDate | null {
  const trimmed = trimText(raw);
  if (!trimmed || isSheetFormulaError(trimmed)) {
    return null;
  }

  const isoMatch = ISO_DATE_PATTERN.exec(trimmed);
  if (isoMatch) {
    return toValidCalendarDate(
      Number.parseInt(isoMatch[1], 10),
      Number.parseInt(isoMatch[2], 10),
      Number.parseInt(isoMatch[3], 10),
    );
  }

  return parseVnDate(trimmed);
}
