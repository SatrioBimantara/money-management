import { eachDay, type DateRange } from '@/lib/date';
import type { Transaction } from '@/types/database';

export interface FinancialSummary {
  income: number;
  expense: number;
  balance: number;
  count: number;
  incomeCount: number;
  expenseCount: number;
}

export interface PersonSummary extends FinancialSummary {
  userId: string;
  name: string;
}

export interface CategorySlice {
  categoryId: string;
  name: string;
  icon: string;
  color: string;
  total: number;
  share: number;
  count: number;
}

export interface DailyPoint {
  date: string;
  value: number;
}

export interface MonthPoint {
  key: string;
  start: string;
  end: string;
  income: number;
  expense: number;
  balance: number;
}

/** Rows are deduplicated by id so a transaction can never be counted twice. */
export function dedupeTransactions(transactions: Transaction[]): Transaction[] {
  const map = new Map<string, Transaction>();
  for (const transaction of transactions) {
    map.set(transaction.id, transaction);
  }
  return Array.from(map.values());
}

export function calculateSummary(transactions: Transaction[]): FinancialSummary {
  const unique = dedupeTransactions(transactions);
  let income = 0;
  let expense = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  for (const transaction of unique) {
    if (transaction.type === 'income') {
      income += transaction.amount;
      incomeCount += 1;
    } else {
      expense += transaction.amount;
      expenseCount += 1;
    }
  }

  return {
    income,
    expense,
    balance: income - expense,
    count: unique.length,
    incomeCount,
    expenseCount,
  };
}

export function summarizeByPerson(
  transactions: Transaction[],
  people: Array<{ id: string; name: string }>,
): PersonSummary[] {
  const unique = dedupeTransactions(transactions);
  return people.map((person) => ({
    userId: person.id,
    name: person.name,
    ...calculateSummary(unique.filter((transaction) => transaction.userId === person.id)),
  }));
}

export function filterByOwner(
  transactions: Transaction[],
  ownerId?: string,
): Transaction[] {
  if (!ownerId) return transactions;
  return transactions.filter((transaction) => transaction.userId === ownerId);
}

export function filterByType(
  transactions: Transaction[],
  type?: 'income' | 'expense',
): Transaction[] {
  if (!type) return transactions;
  return transactions.filter((transaction) => transaction.type === type);
}

export function categoryBreakdown(
  transactions: Transaction[],
  type: 'income' | 'expense' = 'expense',
): CategorySlice[] {
  const unique = dedupeTransactions(transactions).filter(
    (transaction) => transaction.type === type,
  );
  const totals = new Map<string, CategorySlice>();
  let grandTotal = 0;

  for (const transaction of unique) {
    const existing = totals.get(transaction.categoryId);
    if (existing) {
      existing.total += transaction.amount;
      existing.count += 1;
    } else {
      totals.set(transaction.categoryId, {
        categoryId: transaction.categoryId,
        name: transaction.categoryName,
        icon: transaction.categoryIcon,
        color: transaction.categoryColor,
        total: transaction.amount,
        share: 0,
        count: 1,
      });
    }
    grandTotal += transaction.amount;
  }

  return Array.from(totals.values())
    .map((slice) => ({
      ...slice,
      share: grandTotal > 0 ? (slice.total / grandTotal) * 100 : 0,
    }))
    .sort((left, right) => right.total - left.total);
}

export function dailyBalanceSeries(
  transactions: Transaction[],
  range: DateRange,
): DailyPoint[] {
  const dailyNet = new Map<string, number>();
  for (const transaction of dedupeTransactions(transactions)) {
    if (transaction.date < range.start || transaction.date > range.end) continue;
    const delta = transaction.type === 'income' ? transaction.amount : -transaction.amount;
    dailyNet.set(transaction.date, (dailyNet.get(transaction.date) ?? 0) + delta);
  }

  let running = 0;
  return eachDay(range).map((date) => {
    running += dailyNet.get(date) ?? 0;
    return { date, value: running };
  });
}

export function monthlySeries(
  transactions: Transaction[],
  months: DateRange[],
): MonthPoint[] {
  const unique = dedupeTransactions(transactions);
  return months.map((month) => {
    const start = month.start.slice(0, 7);
    const scoped = unique.filter((transaction) => transaction.date.slice(0, 7) === start);
    const summary = calculateSummary(scoped);
    return {
      key: start,
      start: month.start,
      end: month.end,
      income: summary.income,
      expense: summary.expense,
      balance: summary.balance,
    };
  });
}

export function topCategory(
  transactions: Transaction[],
  type: 'income' | 'expense' = 'expense',
): CategorySlice | null {
  return categoryBreakdown(transactions, type)[0] ?? null;
}

export function averageDailySpend(transactions: Transaction[], range: DateRange): number {
  const days = Math.max(eachDay(range).length, 1);
  const summary = calculateSummary(
    dedupeTransactions(transactions).filter(
      (transaction) => transaction.type === 'expense',
    ),
  );
  return summary.expense / days;
}
