import { z } from 'zod';

export const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

export const monthParamSchema = z
  .string()
  .regex(MONTH_REGEX, 'Month must be in YYYY-MM format');

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, 'Date must be in YYYY-MM-DD format')
  .refine((value) => {
    const [year, month, day] = value.split('-').map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    return (
      parsed.getUTCFullYear() === year &&
      parsed.getUTCMonth() === month - 1 &&
      parsed.getUTCDate() === day
    );
  }, 'Invalid calendar date');

export function monthToFirstDay(month: string): string {
  return `${month}-01`;
}

export function nextMonthFirstDay(month: string): string {
  const [year, monthNum] = month.split('-').map(Number);
  const next = new Date(Date.UTC(year, monthNum, 1));
  const y = next.getUTCFullYear();
  const m = String(next.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}-01`;
}

export function previousMonth(month: string): string {
  const [year, monthNum] = month.split('-').map(Number);
  const prev = new Date(Date.UTC(year, monthNum - 2, 1));
  const y = prev.getUTCFullYear();
  const m = String(prev.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}
