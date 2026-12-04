import {
  isSheetFormulaError,
  normalizeCodeKey,
  normalizeTaxId,
  parseVnDate,
  parseVnNumber,
  parseVnPercent,
  trimText,
} from './vn-parser';

describe('vn-parser', () => {
  it('parses Vietnamese dot-grouped integers, padded numbers, and comma-decimals', () => {
    expect(parseVnNumber('1.524')).toBe(1524);
    expect(parseVnNumber('  16.800.000 ')).toBe(16800000);
    expect(parseVnNumber('750.000,00')).toBe(750000);
    expect(parseVnNumber('14.972.100,50')).toBe(14972100.5);
    expect(parseVnNumber('57460000')).toBe(57460000);
    expect(parseVnNumber(250)).toBe(250);
    expect(parseVnNumber('  ')).toBeNull();
    expect(parseVnNumber('#N/A')).toBeNull();
  });

  it('parses Vietnamese comma percentages and decimal ratios onto 0..100 scale', () => {
    expect(parseVnPercent('38,15%')).toBe(38.15);
    expect(parseVnPercent('100,00%')).toBe(100);
    expect(parseVnPercent('0,00%')).toBe(0);
    expect(parseVnPercent('75%')).toBe(75);
    expect(parseVnPercent('0.3815')).toBe(38.15);
    expect(parseVnPercent(0.75)).toBe(75);
    expect(parseVnPercent('0')).toBe(0);
    expect(parseVnPercent('#VALUE!')).toBeNull();
  });

  it('parses DD/MM/YYYY and D/M/YYYY dates and rejects invalid calendar dates', () => {
    expect(parseVnDate('22/5/2026')).toEqual({
      isoDate: '2026-05-22',
      year: 2026,
      month: 5,
      day: 22,
    });
    expect(parseVnDate('31/12/2050')).toEqual({
      isoDate: '2050-12-31',
      year: 2050,
      month: 12,
      day: 31,
    });
    expect(parseVnDate('30/02/2026')).toBeNull();
    expect(parseVnDate('')).toBeNull();
  });

  it('zero-pads Mã Số Thuế to 10 characters and preserves Vietnamese diacritics in codes', () => {
    expect(normalizeTaxId('500391288')).toBe('0500391288');
    expect(normalizeTaxId(' 0106215710 ')).toBe('0106215710');
    expect(normalizeTaxId('')).toBe('');

    expect(trimText(' Quả bóp huyết áp ')).toBe('Quả bóp huyết áp');
    expect(normalizeCodeKey(' bộ 001 ')).toBe('BỘ 001');
    expect(normalizeCodeKey('ure019')).toBe('URE019');

    expect(isSheetFormulaError('#REF!')).toBe(true);
    expect(isSheetFormulaError('OK')).toBe(false);
  });
});
