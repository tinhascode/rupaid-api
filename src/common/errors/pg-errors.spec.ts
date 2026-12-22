import { QueryFailedError } from 'typeorm';
import { describe, expect, it } from 'vitest';
import { isPgForeignKeyViolation, isPgUniqueViolation } from './pg-errors.js';

function pgError(code: string) {
  return new QueryFailedError('SQL', [], Object.assign(new Error('pg'), { code }));
}

describe('pg-errors', () => {
  it('detects PostgreSQL unique violation (23505)', () => {
    expect(isPgUniqueViolation(pgError('23505'))).toBe(true);
    expect(isPgUniqueViolation(pgError('23503'))).toBe(false);
    expect(isPgUniqueViolation(new Error('generic'))).toBe(false);
  });

  it('detects PostgreSQL foreign key violation (23503)', () => {
    expect(isPgForeignKeyViolation(pgError('23503'))).toBe(true);
    expect(isPgForeignKeyViolation(pgError('23505'))).toBe(false);
    expect(isPgForeignKeyViolation(null)).toBe(false);
  });
});
