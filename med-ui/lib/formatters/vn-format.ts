const vnNumberFormatter = new Intl.NumberFormat('vi-VN', {
  maximumFractionDigits: 2,
});

const vnPercentFormatter = new Intl.NumberFormat('vi-VN', {
  maximumFractionDigits: 1,
});

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})/;

/** Format numeric values using Vietnamese dot thousand separators (`1.524`). */
export function formatVnNumber(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '-';
  }
  return vnNumberFormatter.format(value);
}

/** Format VNĐ currency values with dot thousand separators (`2.089.681.950 đ`). */
export function formatVnCurrency(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '-';
  }
  return `${vnNumberFormatter.format(Math.round(value))} đ`;
}

/** Format ISO dates (`YYYY-MM-DD`) to `DD/MM/YYYY` without timezone shifting. */
export function formatVnDate(value: string | null | undefined): string {
  if (!value) {
    return '-';
  }
  const match = ISO_DATE_PATTERN.exec(value.trim());
  if (!match) {
    return value.trim();
  }
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

/** Format a 0..100 percentage scale value for display (`38,2%`). */
export function formatVnPercent(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '-';
  }
  return `${vnPercentFormatter.format(value)}%`;
}

/** Convert 0..100 percentage scale values into `0..1` ratios for Excel `0.0%` formatting. */
export function percentToExcelRatio(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  return value / 100;
}

/** Normalize Vietnamese text (lowercase + strip diacritics including đ/Đ) for accent-insensitive search. */
export function normalizeSearchText(value: string | null | undefined): string {
  if (!value) {
    return '';
  }
  return value
    .trim()
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}
