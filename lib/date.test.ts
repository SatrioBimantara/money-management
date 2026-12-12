import { describe, expect, it } from 'vitest';

import {
  addDays,
  addMonths,
  daysBetween,
  eachDay,
  endOfMonth,
  formatDateLong,
  formatDateShort,
  formatMonthYear,
  formatRangeLabel,
  getPeriodRange,
  getPreviousPeriodRange,
  getRecentMonths,
  isWithinRange,
  isValidISODate,
  parseISODate,
  startOfMonth,
  startOfWeek,
  toISODate,
} from '@/lib/date';

describe('ISO date helpers', () => {
  it('formats local dates without timezone drift', () => {
    const date = new Date(2026, 0, 9, 23, 30);
    expect(toISODate(date)).toBe('2026-01-09');
  });

  it('accepts real calendar dates and rejects impossible ones', () => {
    expect(isValidISODate('2026-02-28')).toBe(true);
    expect(isValidISODate('2028-02-29')).toBe(true);
    expect(isValidISODate('2026-02-29')).toBe(false);
    expect(isValidISODate('2026-13-01')).toBe(false);
    expect(isValidISODate('2026-00-10')).toBe(false);
    expect(isValidISODate('2026-04-31')).toBe(false);
    expect(isValidISODate('09-01-2026')).toBe(false);
    expect(parseISODate('not-a-date')).toBeNull();
  });

  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
  });

  it('clamps month arithmetic to the last valid day', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonths('2026-05-15', -2)).toBe('2026-03-15');
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15');
  });

  it('finds month edges and Monday-based week starts', () => {
    expect(startOfMonth('2026-05-19')).toBe('2026-05-01');
    expect(endOfMonth('2026-02-10')).toBe('2026-02-28');
    expect(endOfMonth('2028-02-10')).toBe('2028-02-29');
    // 2026-05-17 is a Sunday, so the week starts on Monday 2026-05-11.
    expect(startOfWeek('2026-05-17')).toBe('2026-05-11');
    expect(startOfWeek('2026-05-11')).toBe('2026-05-11');
    expect(startOfWeek('2026-05-12')).toBe('2026-05-11');
  });
});

describe('period ranges', () => {
  it('builds week, month, and year ranges from an anchor', () => {
    expect(getPeriodRange('2026-05-17', 'week')).toEqual({
      start: '2026-05-11',
      end: '2026-05-17',
    });
    expect(getPeriodRange('2026-05-17', 'month')).toEqual({
      start: '2026-05-01',
      end: '2026-05-31',
    });
    expect(getPeriodRange('2026-05-17', 'year')).toEqual({
      start: '2026-01-01',
      end: '2026-12-31',
    });
  });

  it('builds previous ranges that can cross a year boundary', () => {
    expect(getPreviousPeriodRange('2026-01-05', 'week')).toEqual({
      start: '2025-12-29',
      end: '2026-01-04',
    });
    expect(getPreviousPeriodRange('2026-01-15', 'month')).toEqual({
      start: '2025-12-01',
      end: '2025-12-31',
    });
    expect(getPreviousPeriodRange('2026-03-01', 'year')).toEqual({
      start: '2025-01-01',
      end: '2025-12-31',
    });
  });

  it('lists recent months oldest first, capped at twelve', () => {
    const months = getRecentMonths('2026-05-19', 3);
    expect(months.map((range) => range.start)).toEqual([
      '2026-03-01',
      '2026-04-01',
      '2026-05-01',
    ]);
    expect(getRecentMonths('2026-05-19', 99)).toHaveLength(12);
    expect(getRecentMonths('2026-05-19', 0)).toHaveLength(1);
  });

  it('checks ranges inclusively and counts days', () => {
    const range = { start: '2026-05-01', end: '2026-05-03' };
    expect(isWithinRange('2026-05-01', range)).toBe(true);
    expect(isWithinRange('2026-05-03', range)).toBe(true);
    expect(isWithinRange('2026-05-04', range)).toBe(false);
    expect(daysBetween('2026-05-01', '2026-05-03')).toBe(2);
    expect(daysBetween('bogus', '2026-05-03')).toBe(0);
    expect(eachDay(range)).toEqual(['2026-05-01', '2026-05-02', '2026-05-03']);
  });
});

describe('display formatting', () => {
  it('formats dates for the interface', () => {
    expect(formatDateLong('2026-05-09')).toBe('9 May 2026');
    expect(formatDateShort('2026-12-31')).toBe('31 Dec 2026');
    expect(formatMonthYear('2026-08-01')).toBe('August 2026');
    expect(formatDateLong('invalid')).toBe('invalid');
  });

  it('formats period labels for every mode', () => {
    expect(formatRangeLabel({ start: '2026-05-01', end: '2026-05-31' }, 'month')).toBe(
      'May 2026',
    );
    expect(formatRangeLabel({ start: '2026-01-01', end: '2026-12-31' }, 'year')).toBe(
      '2026',
    );
    expect(formatRangeLabel({ start: '2026-05-11', end: '2026-05-17' }, 'week')).toBe(
      '11 – 17 May 2026',
    );
    expect(formatRangeLabel({ start: '2026-04-27', end: '2026-05-03' }, 'week')).toBe(
      '27 Apr – 3 May 2026',
    );
    expect(formatRangeLabel({ start: '2025-12-29', end: '2026-01-04' }, 'week')).toBe(
      '29 Dec 2025 – 4 Jan 2026',
    );
  });
});
