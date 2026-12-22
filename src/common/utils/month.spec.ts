import { describe, expect, it } from 'vitest';
import {
  isoDateSchema,
  monthParamSchema,
  monthToFirstDay,
  nextMonthFirstDay,
  previousMonth,
} from './month.js';

describe('month utils', () => {
  describe('monthParamSchema', () => {
    it('accepts valid YYYY-MM values', () => {
      expect(monthParamSchema.safeParse('2027-01').success).toBe(true);
      expect(monthParamSchema.safeParse('2026-12').success).toBe(true);
    });

    it('rejects invalid month formats and out-of-range months', () => {
      expect(monthParamSchema.safeParse('2027-00').success).toBe(false);
      expect(monthParamSchema.safeParse('2027-13').success).toBe(false);
      expect(monthParamSchema.safeParse('2027-1').success).toBe(false);
      expect(monthParamSchema.safeParse('2027-01-01').success).toBe(false);
    });
  });

  describe('isoDateSchema', () => {
    it('accepts valid calendar dates including leap day', () => {
      expect(isoDateSchema.safeParse('2027-01-15').success).toBe(true);
      expect(isoDateSchema.safeParse('2028-02-29').success).toBe(true);
    });

    it('rejects non-existent calendar dates', () => {
      expect(isoDateSchema.safeParse('2027-02-29').success).toBe(false);
      expect(isoDateSchema.safeParse('2027-02-30').success).toBe(false);
      expect(isoDateSchema.safeParse('2027-04-31').success).toBe(false);
      expect(isoDateSchema.safeParse('15/01/2027').success).toBe(false);
    });
  });

  it('normalizes month to first day and computes next/previous month across year boundaries', () => {
    expect(monthToFirstDay('2027-01')).toBe('2027-01-01');
    expect(nextMonthFirstDay('2027-01')).toBe('2027-02-01');
    expect(nextMonthFirstDay('2026-12')).toBe('2027-01-01');
    expect(previousMonth('2027-01')).toBe('2026-12');
    expect(previousMonth('2027-03')).toBe('2027-02');
  });
});
