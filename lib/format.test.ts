import { describe, expect, it } from 'vitest';

import {
  avatarColorFor,
  firstName,
  formatAmountInput,
  formatNumber,
  formatPercent,
  formatRupiah,
  formatRupiahShort,
  formatSignedAmount,
  getInitials,
  parseAmountInput,
  percentChange,
  truncate,
} from '@/lib/format';

describe('Rupiah formatting', () => {
  it('groups thousands with dots and keeps the sign', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(1_250_000)).toBe('1.250.000');
    expect(formatNumber(-1_250_000)).toBe('1.250.000');
    expect(formatNumber(Number.NaN)).toBe('0');
  });

  it('formats full rupiah amounts', () => {
    expect(formatRupiah(0)).toBe('Rp 0');
    expect(formatRupiah(1_250_000)).toBe('Rp 1.250.000');
    expect(formatRupiah(-75_500)).toBe('-Rp 75.500');
    expect(formatRupiah(Number.POSITIVE_INFINITY)).toBe('Rp 0');
  });

  it('formats compact rupiah amounts for charts', () => {
    expect(formatRupiahShort(950)).toBe('Rp 950');
    expect(formatRupiahShort(12_500)).toBe('Rp 12,5 rb');
    expect(formatRupiahShort(2_000_000)).toBe('Rp 2 jt');
    expect(formatRupiahShort(1_250_000_000)).toBe('Rp 1,3 M');
    expect(formatRupiahShort(-2_500_000)).toBe('-Rp 2,5 jt');
  });

  it('prefixes signed transaction amounts by type', () => {
    expect(formatSignedAmount(250_000, 'income')).toBe('+ Rp 250.000');
    expect(formatSignedAmount(-250_000, 'expense')).toBe('- Rp 250.000');
  });
});

describe('amount input parsing', () => {
  it('keeps digits only', () => {
    expect(parseAmountInput('Rp 1.250.000')).toBe(1_250_000);
    expect(parseAmountInput('123abc456')).toBe(123_456);
    expect(parseAmountInput('')).toBe(0);
    expect(parseAmountInput('abc')).toBe(0);
  });

  it('round-trips formatted input', () => {
    expect(formatAmountInput('2500000')).toBe('2.500.000');
    expect(formatAmountInput('')).toBe('');
    expect(formatAmountInput('0')).toBe('');
  });
});

describe('percentages', () => {
  it('formats signed percentages with Indonesian decimal commas', () => {
    expect(formatPercent(10.5)).toBe('+10,5%');
    expect(formatPercent(-3.25)).toBe('-3,3%');
    expect(formatPercent(0)).toBe('0%');
    expect(formatPercent(null)).toBe('—');
    expect(formatPercent(Number.NaN)).toBe('—');
  });

  it('computes change against a previous value', () => {
    expect(percentChange(120, 100)).toBeCloseTo(20);
    expect(percentChange(80, 100)).toBeCloseTo(-20);
    expect(percentChange(100, 0)).toBeNull();
    expect(percentChange(Number.NaN, 10)).toBeNull();
  });
});

describe('names and labels', () => {
  it('derives initials for avatars', () => {
    expect(getInitials('Bim')).toBe('BI');
    expect(getInitials('Bim Prasetyo')).toBe('BP');
    expect(getInitials('  via  ')).toBe('VI');
    expect(getInitials('   ')).toBe('?');
  });

  it('takes the first name', () => {
    expect(firstName(' Bim Prasetyo ')).toBe('Bim');
    expect(firstName('Via')).toBe('Via');
  });

  it('truncates long labels predictably', () => {
    expect(truncate('short', 10)).toBe('short');
    expect(truncate('1234567890', 5)).toBe('1234…');
  });

  it('returns stable avatar colors for the same seed', () => {
    expect(avatarColorFor('user-1')).toBe(avatarColorFor('user-1'));
    expect(avatarColorFor('')).toMatch(/^#[0-9A-F]{6}$/i);
  });
});
