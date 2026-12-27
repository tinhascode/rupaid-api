import { describe, expect, it } from 'vitest';
import { isValidPhone, normalizePhone } from './phone.js';

describe('phone', () => {
  it('normalizes Brazilian numbers to country code 55', () => {
    expect(normalizePhone('(11) 98765-4321')).toBe('5511987654321');
    expect(normalizePhone('5511987654321')).toBe('5511987654321');
    expect(normalizePhone('1133334444')).toBe('551133334444');
  });

  it('rejects incomplete or invalid numbers', () => {
    expect(isValidPhone('98765-4321')).toBe(false);
    expect(isValidPhone('01234567890')).toBe(false);
    expect(normalizePhone('')).toBeNull();
  });
});
