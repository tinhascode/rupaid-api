import { QueryFailedError } from 'typeorm';

function getPgErrorCode(error: unknown): string | undefined {
  if (error instanceof QueryFailedError) {
    const driverError = error.driverError as { code?: string } | undefined;
    return driverError?.code;
  }
  return undefined;
}

export function isPgUniqueViolation(error: unknown): boolean {
  return getPgErrorCode(error) === '23505';
}

export function isPgForeignKeyViolation(error: unknown): boolean {
  return getPgErrorCode(error) === '23503';
}
