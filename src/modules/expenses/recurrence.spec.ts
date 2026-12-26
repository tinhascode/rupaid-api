import { describe, expect, it } from 'vitest';
import {
  expenseMonthImpact,
  occurrenceDateForMonth,
  yearlyShareCents,
} from './recurrence.js';

describe('expense recurrence', () => {
  it('clamps the occurrence day on short months', () => {
    expect(occurrenceDateForMonth('2027-01-31', '2027-02')).toBe('2027-02-28');
    expect(occurrenceDateForMonth('2028-01-31', '2028-02')).toBe('2028-02-29');
    expect(occurrenceDateForMonth('2027-01-13', '2027-03')).toBe('2027-03-13');
  });

  it('spreads leftover cents across the first months of a yearly cycle', () => {
    const shares = Array.from({ length: 12 }, (_, index) => yearlyShareCents(10_000, index));
    expect(shares).toEqual([834, 834, 834, 834, 833, 833, 833, 833, 833, 833, 833, 833]);
    expect(shares.reduce((sum, value) => sum + value, 0)).toBe(10_000);
  });

  it('keeps a one-time expense only in the month of its date', () => {
    const expense = {
      amountCents: 4990,
      date: '2027-01-15',
      recurrence: 'NONE' as const,
      cancelledAt: null,
    };

    expect(expenseMonthImpact(expense, '2027-01')).toEqual({
      occurrenceDate: '2027-01-15',
      monthAmountCents: 4990,
    });
    expect(expenseMonthImpact(expense, '2027-02')).toBeNull();
  });

  it('charges a monthly expense in every month from the start date until cancel', () => {
    const expense = {
      amountCents: 3990,
      date: '2026-01-13',
      recurrence: 'MONTHLY' as const,
      cancelledAt: '2026-03-20',
    };

    expect(expenseMonthImpact(expense, '2025-12')).toBeNull();
    expect(expenseMonthImpact(expense, '2026-01')).toEqual({
      occurrenceDate: '2026-01-13',
      monthAmountCents: 3990,
    });
    expect(expenseMonthImpact(expense, '2026-02')).toEqual({
      occurrenceDate: '2026-02-13',
      monthAmountCents: 3990,
    });
    expect(expenseMonthImpact(expense, '2026-03')).toEqual({
      occurrenceDate: '2026-03-13',
      monthAmountCents: 3990,
    });
    expect(expenseMonthImpact(expense, '2026-04')).toBeNull();
  });

  it('prorates a yearly expense across 12 months and renews the cycle', () => {
    const expense = {
      amountCents: 12_000,
      date: '2027-01-13',
      recurrence: 'YEARLY' as const,
      cancelledAt: null,
    };

    expect(expenseMonthImpact(expense, '2026-12')).toBeNull();
    expect(expenseMonthImpact(expense, '2027-01')).toEqual({
      occurrenceDate: '2027-01-13',
      monthAmountCents: 1000,
    });
    expect(expenseMonthImpact(expense, '2027-12')).toEqual({
      occurrenceDate: '2027-12-13',
      monthAmountCents: 1000,
    });
    expect(expenseMonthImpact(expense, '2028-01')).toEqual({
      occurrenceDate: '2028-01-13',
      monthAmountCents: 1000,
    });
  });
});
