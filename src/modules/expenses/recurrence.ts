import type { ExpenseRecurrence } from './entities/expense.entity.js';

export interface RecurringExpenseLike {
  amountCents: number;
  date: string;
  recurrence: ExpenseRecurrence;
  cancelledAt: string | null;
}

export interface ExpenseMonthImpact {
  occurrenceDate: string;
  monthAmountCents: number;
}

export function monthFromIsoDate(date: string): string {
  return date.slice(0, 7);
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function monthsBetween(startMonth: string, targetMonth: string): number {
  const [startYear, startMonthNum] = startMonth.split('-').map(Number);
  const [targetYear, targetMonthNum] = targetMonth.split('-').map(Number);
  return (targetYear - startYear) * 12 + (targetMonthNum - startMonthNum);
}

export function occurrenceDateForMonth(startDate: string, month: string): string {
  const startDay = Number(startDate.slice(8, 10));
  const [year, monthNum] = month.split('-').map(Number);
  const day = Math.min(startDay, daysInMonth(year, monthNum));
  return `${month}-${String(day).padStart(2, '0')}`;
}

export function yearlyShareCents(amountCents: number, cycleIndex: number): number {
  const base = Math.floor(amountCents / 12);
  const remainder = amountCents % 12;
  return base + (cycleIndex < remainder ? 1 : 0);
}

export function isMonthActive(
  startDate: string,
  cancelledAt: string | null,
  month: string,
): boolean {
  if (month < monthFromIsoDate(startDate)) return false;
  if (!cancelledAt) return true;
  return month <= monthFromIsoDate(cancelledAt);
}

export function expenseMonthImpact(
  expense: RecurringExpenseLike,
  month: string,
): ExpenseMonthImpact | null {
  if (!isMonthActive(expense.date, expense.cancelledAt, month)) return null;

  const startMonth = monthFromIsoDate(expense.date);

  if (expense.recurrence !== 'MONTHLY' && expense.recurrence !== 'YEARLY') {
    if (startMonth !== month) return null;
    return { occurrenceDate: expense.date, monthAmountCents: expense.amountCents };
  }

  const occurrenceDate =
    startMonth === month ? expense.date : occurrenceDateForMonth(expense.date, month);

  if (expense.recurrence === 'MONTHLY') {
    return { occurrenceDate, monthAmountCents: expense.amountCents };
  }

  const cycleIndex = monthsBetween(startMonth, month) % 12;
  return {
    occurrenceDate,
    monthAmountCents: yearlyShareCents(expense.amountCents, cycleIndex),
  };
}
