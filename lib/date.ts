export type PeriodMode = 'week' | 'month' | 'year';

export interface DateRange {
  start: string;
  end: string;
}

const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const pad = (value: number): string => String(value).padStart(2, '0');

/** Local-time ISO date (YYYY-MM-DD). Never uses toISOString() to avoid timezone drift. */
export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseISODate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function isValidISODate(value: string): boolean {
  return parseISODate(value) !== null;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDays(value: string, amount: number): string {
  const date = parseISODate(value);
  if (!date) return value;
  date.setDate(date.getDate() + amount);
  return toISODate(date);
}

export function addMonths(value: string, amount: number): string {
  const date = parseISODate(value);
  if (!date) return value;
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + amount);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, lastDay));
  return toISODate(date);
}

export function startOfMonth(value: string): string {
  const date = parseISODate(value);
  if (!date) return value;
  return toISODate(new Date(date.getFullYear(), date.getMonth(), 1, 12));
}

export function endOfMonth(value: string): string {
  const date = parseISODate(value);
  if (!date) return value;
  return toISODate(new Date(date.getFullYear(), date.getMonth() + 1, 0, 12));
}

export function startOfWeek(value: string): string {
  const date = parseISODate(value);
  if (!date) return value;
  const offset = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - offset);
  return toISODate(date);
}

export function getPeriodRange(anchorISO: string, mode: PeriodMode): DateRange {
  const anchor = parseISODate(anchorISO) ?? new Date();
  const date = toISODate(anchor);
  if (mode === 'week') {
    const start = startOfWeek(date);
    return { start, end: addDays(start, 6) };
  }
  if (mode === 'month') {
    return { start: startOfMonth(date), end: endOfMonth(date) };
  }
  const year = anchor.getFullYear();
  return { start: `${year}-01-01`, end: `${year}-12-31` };
}

export function getPreviousPeriodRange(
  anchorISO: string,
  mode: PeriodMode,
): DateRange {
  if (mode === 'week') {
    return getPeriodRange(addDays(anchorISO, -7), 'week');
  }
  if (mode === 'month') {
    return getPeriodRange(addMonths(anchorISO, -1), 'month');
  }
  const year = (parseISODate(anchorISO)?.getFullYear() ?? new Date().getFullYear()) - 1;
  return { start: `${year}-01-01`, end: `${year}-12-31` };
}

export function formatDateLong(value: string): string {
  const date = parseISODate(value);
  if (!date) return value;
  return `${date.getDate()} ${MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatDateShort(value: string): string {
  const date = parseISODate(value);
  if (!date) return value;
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatMonthYear(value: string): string {
  const date = parseISODate(value);
  if (!date) return value;
  return `${MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatMonthShort(value: string): string {
  const date = parseISODate(value);
  if (!date) return value;
  return MONTHS_SHORT[date.getMonth()] ?? '';
}

export function formatRangeLabel(range: DateRange, mode: PeriodMode): string {
  const start = parseISODate(range.start);
  const end = parseISODate(range.end);
  if (!start || !end) return '';
  if (mode === 'month') return formatMonthYear(range.start);
  if (mode === 'year') return String(start.getFullYear());
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()} – ${end.getDate()} ${MONTHS_SHORT[start.getMonth()]} ${start.getFullYear()}`;
  }
  if (start.getFullYear() === end.getFullYear()) {
    return `${start.getDate()} ${MONTHS_SHORT[start.getMonth()]} – ${end.getDate()} ${MONTHS_SHORT[end.getMonth()]} ${start.getFullYear()}`;
  }
  return `${formatDateShort(range.start)} – ${formatDateShort(range.end)}`;
}

export function formatDayLabel(value: string): string {
  const today = todayISO();
  if (value === today) return 'Today';
  if (value === addDays(today, -1)) return 'Yesterday';
  return formatDateShort(value);
}

export function formatWeekday(value: string): string {
  const date = parseISODate(value);
  return date ? (DAYS_SHORT[date.getDay()] ?? '') : '';
}

export function eachDay(range: DateRange): string[] {
  const days: string[] = [];
  let cursor = range.start;
  let guard = 0;
  while (cursor <= range.end && guard < 400) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return days;
}

export function getRecentMonths(anchorISO: string, count: number): DateRange[] {
  const ranges: DateRange[] = [];
  const safeCount = Math.max(1, Math.min(count, 12));
  for (let index = safeCount - 1; index >= 0; index -= 1) {
    ranges.push(getPeriodRange(addMonths(startOfMonth(anchorISO), -index), 'month'));
  }
  return ranges;
}

export function isWithinRange(value: string, range: DateRange): boolean {
  return value >= range.start && value <= range.end;
}

export function daysBetween(startISO: string, endISO: string): number {
  const start = parseISODate(startISO);
  const end = parseISODate(endISO);
  if (!start || !end) return 0;
  return Math.round((end.getTime() - start.getTime()) / 86_400_000);
}
