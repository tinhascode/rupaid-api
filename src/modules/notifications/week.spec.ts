import { describe, expect, it } from 'vitest';
import {
  birthdayFallsInRange,
  currentMonthRange,
  currentWeekRange,
  formatBrlFromCents,
  isLastDayOfMonth,
  monthLabelPt,
  monthsInRange,
} from './week.js';

describe('week helpers', () => {
  it('builds Monday-Sunday range for a Saturday', () => {
    expect(currentWeekRange('2026-12-26')).toEqual({
      start: '2026-12-21',
      end: '2026-12-27',
    });
  });

  it('lists months overlapping a week that crosses month boundary', () => {
    expect(monthsInRange('2026-12-28', '2027-01-03')).toEqual(['2026-12', '2027-01']);
  });

  it('formats cents as BRL and detects birthday inside the week', () => {
    expect(formatBrlFromCents(4990)).toMatch(/49,90/);
    expect(birthdayFallsInRange('1995-12-25', '2026-12-21', '2026-12-27')).toBe(true);
    expect(birthdayFallsInRange('1995-01-01', '2026-12-21', '2026-12-27')).toBe(false);
  });

  it('builds the current month range and detects the last day', () => {
    expect(currentMonthRange('2026-12-26')).toEqual({
      start: '2026-12-01',
      end: '2026-12-31',
      month: '2026-12',
    });
    expect(isLastDayOfMonth('2026-12-31')).toBe(true);
    expect(isLastDayOfMonth('2026-12-26')).toBe(false);
    expect(monthLabelPt('2026-12')).toBe('dezembro de 2026');
  });
});

