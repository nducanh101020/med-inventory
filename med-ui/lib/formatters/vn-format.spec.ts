import { describe, expect, it } from 'vitest';
import {
  formatVnCurrency,
  formatVnDate,
  formatVnNumber,
  formatVnPercent,
  normalizeSearchText,
  percentToExcelRatio,
} from '@/lib/formatters/vn-format';

describe('Vietnamese domain formatters', () => {
  it('formats numbers with dot thousand separators and safe fallback', () => {
    expect(formatVnNumber(1524)).toBe('1.524');
    expect(formatVnNumber(510333)).toBe('510.333');
    expect(formatVnNumber(0)).toBe('0');
    expect(formatVnNumber(null)).toBe('-');
  });

  it('formats VNĐ currency amounts with dot separators', () => {
    expect(formatVnCurrency(2089681950)).toBe('2.089.681.950 đ');
    expect(formatVnCurrency(null)).toBe('-');
  });

  it('formats ISO dates as DD/MM/YYYY', () => {
    expect(formatVnDate('2026-05-22')).toBe('22/05/2026');
    expect(formatVnDate(null)).toBe('-');
  });

  it('formats percentages and converts 0..100 values to Excel ratios', () => {
    expect(formatVnPercent(38.15)).toBe('38,2%');
    expect(formatVnPercent(0)).toBe('0%');
    expect(formatVnPercent(null)).toBe('-');
    expect(percentToExcelRatio(38.15)).toBeCloseTo(0.3815, 6);
    expect(percentToExcelRatio(null)).toBeNull();
  });

  it('normalizes Vietnamese accents including đ/Đ for search', () => {
    expect(normalizeSearchText('  Bộ Đặt Nội Khí Quản ĐẶC BIỆT  ')).toBe(
      'bo dat noi khi quan dac biet',
    );
  });
});
