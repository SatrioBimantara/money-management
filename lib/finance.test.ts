import { describe, expect, it } from 'vitest';

import {
  averageDailySpend,
  calculateSummary,
  categoryBreakdown,
  dailyBalanceSeries,
  dedupeTransactions,
  monthlySeries,
  summarizeByPerson,
  topCategory,
} from '@/lib/finance';
import type { Transaction } from '@/types/database';

let counter = 0;

function makeTransaction(overrides: Partial<Transaction> = {}): Transaction {
  counter += 1;
  return {
    id: `tx-${counter}`,
    spaceId: 'space-1',
    userId: 'user-bim',
    description: 'Coffee',
    amount: 50_000,
    type: 'expense',
    categoryId: 'cat-food',
    categoryName: 'Food & Beverage',
    categoryIcon: 'utensils',
    categoryColor: '#7C6A4A',
    date: '2026-05-10',
    notes: null,
    createdAt: '2026-05-10T08:00:00.000Z',
    updatedAt: '2026-05-10T08:00:00.000Z',
    ownerName: 'Bim',
    ...overrides,
  };
}

describe('financial summaries', () => {
  it('separates income and expense and computes the balance', () => {
    const summary = calculateSummary([
      makeTransaction({ type: 'income', amount: 5_000_000 }),
      makeTransaction({ type: 'expense', amount: 1_250_000 }),
      makeTransaction({ type: 'expense', amount: 750_000 }),
    ]);

    expect(summary).toEqual({
      income: 5_000_000,
      expense: 2_000_000,
      balance: 3_000_000,
      count: 3,
      incomeCount: 1,
      expenseCount: 2,
    });
  });

  it('does not double count the same transaction id', () => {
    const transaction = makeTransaction({ id: 'same-id', amount: 90_000 });
    const summary = calculateSummary([transaction, { ...transaction }, { ...transaction }]);

    expect(summary.count).toBe(1);
    expect(summary.expense).toBe(90_000);
    expect(dedupeTransactions([transaction, { ...transaction }])).toHaveLength(1);
  });

  it('returns zeroed values for an empty ledger', () => {
    expect(calculateSummary([])).toEqual({
      income: 0,
      expense: 0,
      balance: 0,
      count: 0,
      incomeCount: 0,
      expenseCount: 0,
    });
  });

  it('summarizes each person independently', () => {
    const people = summarizeByPerson(
      [
        makeTransaction({ userId: 'bim', type: 'income', amount: 1_000_000 }),
        makeTransaction({ userId: 'bim', type: 'expense', amount: 200_000 }),
        makeTransaction({ userId: 'via', type: 'expense', amount: 300_000 }),
      ],
      [
        { id: 'bim', name: 'Bim' },
        { id: 'via', name: 'Via' },
        { id: 'ghost', name: 'Ghost' },
      ],
    );

    expect(people.map((person) => person.name)).toEqual(['Bim', 'Via', 'Ghost']);
    expect(people[0]).toMatchObject({ userId: 'bim', balance: 800_000, count: 2 });
    expect(people[1]).toMatchObject({ userId: 'via', expense: 300_000, count: 1 });
    expect(people[2]).toMatchObject({ userId: 'ghost', count: 0, balance: 0 });
  });
});

describe('category breakdown', () => {
  it('groups by category, sorts by total, and reports share', () => {
    const slices = categoryBreakdown([
      makeTransaction({ categoryId: 'food', amount: 100_000 }),
      makeTransaction({ categoryId: 'food', amount: 100_000 }),
      makeTransaction({ categoryId: 'transport', amount: 300_000 }),
      makeTransaction({ categoryId: 'salary', amount: 9_000_000, type: 'income' }),
    ]);

    expect(slices).toHaveLength(2);
    expect(slices[0]).toMatchObject({ categoryId: 'transport', total: 300_000, share: 60 });
    expect(slices[1]).toMatchObject({ categoryId: 'food', total: 200_000, count: 2 });
    expect((slices[0]?.share ?? 0) + (slices[1]?.share ?? 0)).toBeCloseTo(100);
    expect(topCategory([
      makeTransaction({ categoryId: 'food', amount: 100_000 }),
      makeTransaction({ categoryId: 'transport', amount: 300_000 }),
    ])?.categoryId).toBe('transport');
  });

  it('filters income categories when requested', () => {
    const slices = categoryBreakdown(
      [
        makeTransaction({ type: 'income', categoryId: 'salary', amount: 7_000_000 }),
        makeTransaction({ type: 'expense', categoryId: 'food', amount: 100_000 }),
      ],
      'income',
    );
    expect(slices).toHaveLength(1);
    expect(slices[0]).toMatchObject({ categoryId: 'salary', share: 100 });
  });
});

describe('time series', () => {
  const range = { start: '2026-05-01', end: '2026-05-04' };

  it('builds a running daily balance over the requested range', () => {
    const points = dailyBalanceSeries(
      [
        makeTransaction({ date: '2026-05-01', type: 'income', amount: 1_000_000 }),
        makeTransaction({ date: '2026-05-02', type: 'expense', amount: 250_000 }),
        makeTransaction({ date: '2026-05-04', type: 'expense', amount: 50_000 }),
        makeTransaction({ date: '2026-06-01', type: 'income', amount: 99_000_000 }),
      ],
      range,
    );

    expect(points.map((point) => point.date)).toEqual([
      '2026-05-01',
      '2026-05-02',
      '2026-05-03',
      '2026-05-04',
    ]);
    expect(points.map((point) => point.value)).toEqual([1_000_000, 750_000, 750_000, 700_000]);
  });

  it('aggregates monthly income, expense, and balance', () => {
    const months = monthlySeries(
      [
        makeTransaction({ date: '2026-04-10', type: 'income', amount: 4_000_000 }),
        makeTransaction({ date: '2026-04-11', type: 'expense', amount: 1_000_000 }),
        makeTransaction({ date: '2026-05-02', type: 'expense', amount: 300_000 }),
      ],
      [
        { start: '2026-04-01', end: '2026-04-30' },
        { start: '2026-05-01', end: '2026-05-31' },
      ],
    );

    expect(months).toEqual([
      {
        key: '2026-04',
        start: '2026-04-01',
        end: '2026-04-30',
        income: 4_000_000,
        expense: 1_000_000,
        balance: 3_000_000,
      },
      {
        key: '2026-05',
        start: '2026-05-01',
        end: '2026-05-31',
        income: 0,
        expense: 300_000,
        balance: -300_000,
      },
    ]);
  });

  it('averages expenses across the number of days in the range', () => {
    const average = averageDailySpend(
      [
        makeTransaction({ date: '2026-05-01', amount: 100_000 }),
        makeTransaction({ date: '2026-05-02', amount: 300_000 }),
      ],
      range,
    );
    expect(average).toBe(100_000);
  });
});
